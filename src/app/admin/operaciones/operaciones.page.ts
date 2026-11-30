import { AdminSessionComponent } from '../admin-session.component';
import { apiErrorMessage } from '../../services/api-feedback';
import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { AlertController, IonicModule } from '@ionic/angular';
import { Subject, catchError, exhaustMap, finalize, of, retry, takeUntil, throwError, timer } from 'rxjs';
import { OpsChaosRequest, OpsEvent, OpsInvariants, OpsService as OpsServiceTopology, OpsServiceName, OpsTimelineEntry, OpsTopology, InfraHealth } from '../../interfaces/ops.interface';
import { OpsService } from '../../services/ops.service';
import { OpsServiceCardComponent } from './service-card.component';
import { OpsTimelineComponent } from './timeline.component';
import { OpsInvariantsComponent } from './invariants.component';

const SERVICE_GUIDE: Record<OpsServiceName, { responsibility: string; concept: string }> = {
  gateway: {
    responsibility: 'Entrada única: login, PIN, JWT, usuarios, enrutamiento y operaciones.',
    concept: 'Round-robin, health checks, circuit breaker por instancia, reintentos GET con backoff, rate limit y autenticación centralizada.'
  },
  menu: {
    responsibility: 'Comidas, productos, categorías, precios, mesas y estados.',
    concept: 'Escalado horizontal sin estado y caché Redis para las lecturas.'
  },
  ordenes: {
    responsibility: 'Gestiona órdenes y pedidos, coordina la saga y alimenta la cocina.',
    concept: 'Saga orquestada con compensación y mensajería RabbitMQ en la cola durable cocina.pedidos.'
  },
  tiqueteras: {
    responsibility: 'Administra saldo, carga y consumo de tickets.',
    concept: 'Exclusión mutua distribuida: lock Redis con TTL, fencing token y UPDATE condicional en Postgres.'
  },
  caja: {
    responsibility: 'Registra pagos y cierres de caja.',
    concept: 'Elección de líder por lease Redis y epoch; replicación activo-pasivo síncrona y failover automático.'
  }
};

@Component({
  selector: 'app-operaciones', standalone: true,
  imports: [AdminSessionComponent, CommonModule, FormsModule, IonicModule, OpsServiceCardComponent, OpsTimelineComponent, OpsInvariantsComponent],
  templateUrl: './operaciones.page.html', styleUrls: ['./operaciones.page.scss']
})
export class OperacionesPage {
  private readonly ops = inject(OpsService);
  private readonly alerts = inject(AlertController);
  private readonly destroyRef = inject(DestroyRef);
  private readonly leave$ = new Subject<void>();
  private active = false;
  private sequence = 0;
  private highlightUntil = 0;
  private pendingAlert: HTMLIonAlertElement | null = null;
  readonly guide = SERVICE_GUIDE;
  readonly names: OpsServiceName[] = ['gateway', 'menu', 'ordenes', 'tiqueteras', 'caja'];
  services: OpsServiceTopology[] = this.names.map(service => ({ service, instances: [] }));
  topology: OpsTopology | null = null;
  lastUpdated: Date | null = null;
  topologyError = '';
  streamError = '';
  streamStatus = 'Conectando';
  chaosToken = '';
  chaosBusy = false;
  chaosMessage = '';
  chaosError = '';
  highlightedNode = '';
  entries: OpsTimelineEntry[] = [];
  invariants: OpsInvariants | null = null;
  invariantLoading = false;
  invariantError = '';
  invariantCheckedAt: Date | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.active = false;
      this.chaosToken = '';
      this.leave$.next();
      this.leave$.complete();
      void this.pendingAlert?.dismiss(undefined, 'cancel');
    });
  }

  // Ionic conserva páginas en el router outlet: cerrar también al salir,
  // además de takeUntilDestroyed, evita conexiones en vistas ocultas.
  ionViewWillEnter(): void {
    if (this.active) { return; }
    this.active = true;
    if (this.lastUpdated) { this.topologyError = 'Actualizando la última lectura al volver al panel.'; }
    this.streamStatus = 'Conectando';
    timer(0, 1000).pipe(
      exhaustMap(() => this.ops.topology().pipe(catchError(error => {
        this.topologyError = this.errorMessage(error);
        return this.isAuthError(error) ? throwError(() => error) : of(null);
      }))),
      takeUntil(this.leave$), takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: topology => {
        if (!topology) { return; }
        this.topology = topology;
        this.services = this.names.map(service => topology.services.find(item => item.service === service) ?? { service, instances: [] });
        this.lastUpdated = new Date();
        this.topologyError = '';
        if (Date.now() > this.highlightUntil) { this.highlightedNode = ''; }
      },
      error: error => {
        this.topologyError = this.errorMessage(error);
        if (this.isAuthError(error)) {
          this.streamStatus = 'Acceso denegado';
          this.streamError = this.topologyError;
          this.leave$.next();
        }
      }
    });
    this.ops.events(() => {
      this.streamStatus = 'Conectado';
      this.streamError = '';
    }).pipe(
      retry({ resetOnSuccess: true, delay: (error, retryCount) => {
        const delayMs = Math.min(1000 * 2 ** Math.min(retryCount - 1, 5), 30000);
        this.streamError = this.errorMessage(error);
        this.streamStatus = this.isAuthError(error) ? 'Acceso denegado' : `Reconectando en ${delayMs / 1000} s`;
        return this.isAuthError(error) ? throwError(() => error) : timer(delayMs);
      } }),
      takeUntil(this.leave$), takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: event => {
        this.streamStatus = 'Conectado';
        this.streamError = '';
        this.receiveEvent(event);
      },
      error: error => { this.streamError = this.errorMessage(error); }
    });
  }

  ionViewWillLeave(): void {
    this.active = false;
    this.leave$.next();
    this.chaosToken = '';
    void this.pendingAlert?.dismiss(undefined, 'cancel');
  }

  async runChaos(request: OpsChaosRequest): Promise<void> {
    if (!this.active || this.chaosBusy || !this.chaosToken.trim()) { return; }
    this.chaosBusy = true;
    this.chaosError = '';
    this.chaosMessage = '';
    if (request.action === 'kill') {
      try {
        const alert = await this.alerts.create({
          header: 'Confirmar caída de instancia',
          message: `¿Matar ${request.target}? Se interrumpirá de inmediato.`,
          buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Matar instancia', role: 'confirm' }]
        });
        if (!this.active) { this.chaosBusy = false; return; }
        this.pendingAlert = alert;
        await alert.present();
        const result = await alert.onDidDismiss();
        this.pendingAlert = null;
        if (result.role !== 'confirm' || !this.active) { this.chaosBusy = false; return; }
      } catch {
        this.chaosBusy = false;
        this.chaosError = 'No se pudo abrir la confirmación. La acción no se envió.';
        return;
      }
    }
    if (!this.active || !this.chaosToken.trim()) { this.chaosBusy = false; return; }
    this.ops.chaos(request, this.chaosToken.trim()).pipe(
      takeUntil(this.leave$), takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.chaosBusy = false; })
    ).subscribe({
      next: () => {
        this.chaosMessage = `Acción ${request.action} aceptada para ${request.target}. Consulte la topología para ver el resultado.`;
        this.invariants = null;
        this.invariantCheckedAt = null;
      },
      error: error => { this.chaosError = this.errorMessage(error, true); }
    });
  }

  verifyInvariants(): void {
    if (!this.active || this.invariantLoading) { return; }
    this.invariantLoading = true;
    this.invariantError = '';
    // No mantener un resultado verde anterior mientras se consulta o si falla.
    this.invariants = null;
    this.invariantCheckedAt = null;
    this.ops.invariants().pipe(
      takeUntil(this.leave$), takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.invariantLoading = false; })
    ).subscribe({
      next: result => { this.invariants = result; this.invariantCheckedAt = new Date(); },
      error: error => { this.invariantError = this.errorMessage(error); }
    });
  }

  healthLabel(value: InfraHealth | null | undefined): string {
    const healthy = this.health(value);
    return healthy === null ? 'Sin datos' : healthy ? '● Sana' : '● Caída';
  }

  health(value: InfraHealth | null | undefined): boolean | null {
    return value?.healthy ?? null;
  }

  trackService(_index: number, service: OpsServiceTopology): string { return service.service; }

  private receiveEvent(event: OpsEvent): void {
    if (event.type === 'leader_changed') {
      this.highlightedNode = event.nodeId;
      this.highlightUntil = Date.now() + 4000;
    }
    this.entries = [{ key: ++this.sequence, at: new Date(event.at), message: event.message }, ...this.entries].slice(0, 100);
  }

  private isAuthError(error: unknown): boolean {
    return error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403);
  }

  private errorMessage(error: unknown, chaos = false): string {
    if (error instanceof HttpErrorResponse) {
      if ([409, 423, 429, 503].includes(error.status)) return apiErrorMessage(error);
      if (error.status === 401) { return '401 · Sesión no válida o vencida. Inicie sesión nuevamente.'; }
      if (error.status === 403) { return chaos ? '403 · Acción denegada. Verifique el rol admin y el token de caos.' : '403 · Este panel requiere el rol admin.'; }
      if (error.status === 0 || error.status >= 500) { return 'Gateway no disponible o sin conexión. Los datos anteriores pueden estar obsoletos.'; }
      if (error.status === 404) { return '404 · Endpoint de operaciones no disponible en este gateway.'; }
      if (error.status === 429) { return '429 · Límite de peticiones alcanzado. Espere antes de reintentar.'; }
      return `Error HTTP ${error.status}. No se pudo completar la solicitud.`;
    }
    return error instanceof Error && error.name === 'TimeoutError'
      ? 'El gateway no respondió a tiempo. Los datos anteriores pueden estar obsoletos.'
      : 'Se interrumpió la comunicación con el gateway.';
  }
}
