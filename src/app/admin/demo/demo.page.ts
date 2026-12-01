import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { AlertController, IonicModule } from '@ionic/angular';
import { Subject, catchError, exhaustMap, finalize, of, retry, takeUntil, throwError, timer } from 'rxjs';
import { OpsContentionResult, OpsInstance, OpsTimelineEntry, OpsTopology } from '../../interfaces/ops.interface';
import { apiErrorMessage } from '../../services/api-feedback';
import { OpsService } from '../../services/ops.service';
import { OpsTimelineComponent } from '../operaciones/timeline.component';

@Component({
  selector: 'app-demo',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, OpsTimelineComponent],
  templateUrl: './demo.page.html',
  styleUrls: ['./demo.page.scss']
})
export class DemoPage {
  private readonly ops = inject(OpsService);
  private readonly alerts = inject(AlertController);
  private readonly destroyRef = inject(DestroyRef);
  private readonly leave$ = new Subject<void>();
  private active = false;
  private sequence = 0;
  private pendingAlert: HTMLIonAlertElement | null = null;
  private killStartedAt: number | null = null;
  private killAccepted = false;
  private killedEpoch: number | null = null;
  private observedFailoverMs: number | null = null;

  readonly c4Views = [
    {
      id: 'contexto', label: 'Nivel 1 Contexto', title: 'Contexto del sistema', file: '01-contexto.svg',
      description: 'Los cuatro roles usan el mismo sistema, con permisos diferentes. PostgreSQL, Redis y RabbitMQ son infraestructura interna; no se identificaron sistemas de negocio externos en estos flujos.'
    },
    {
      id: 'contenedores', label: 'Nivel 2 Contenedores', title: 'Contenedores de Tiquetera', file: '02-contenedores.svg',
      description: 'La SPA Ionic/Angular se inicia aparte del Compose y se comunica con el gateway por HTTP/JSON y SSE para los eventos del panel admin. La vista muestra los servicios, sus réplicas y la infraestructura interna; HTTPS requiere terminación TLS adicional, ausente en este Compose.'
    },
    {
      id: 'tiqueteras', label: 'Nivel 3 Tiqueteras', title: 'Componentes de Tiqueteras', file: '03-tiqueteras.svg',
      description: 'Preflight, lookup y actualización son responsabilidades y métodos del mismo TiqueterasService, no servicios desplegados adicionales. El controlador público y el interno comparten ese servicio; las tres réplicas comparten db_tiqueteras y Redis.'
    },
    {
      id: 'ordenes', label: 'Nivel 3 Órdenes', title: 'Componentes de Órdenes y su worker', file: '04-ordenes.svg',
      description: 'Admisión y saga son responsabilidades de OrdenesService; el outbox es una entidad, no un proceso independiente. KitchenService publica y consume en ordenes-cocina, por lo que se muestran dos límites de contenedor aunque su código pertenece a apps/ordenes.'
    }
  ];
  selectedC4 = this.c4Views[1];
  c4ViewerOpen = false;
  c4Zoom = 1;
  c4PanX = 0;
  c4PanY = 0;
  private c4Pointer: { id: number; x: number; y: number } | null = null;

  get c4Source(): string { return `assets/c4/${this.selectedC4.file}`; }

  get c4Transform(): string {
    return `translate(${this.c4PanX}px, ${this.c4PanY}px) scale(${this.c4Zoom})`;
  }

  selectC4(id: unknown): void {
    const view = this.c4Views.find(candidate => candidate.id === id);
    if (view) this.selectedC4 = view;
    this.fitC4();
  }

  fitC4(): void {
    this.c4Zoom = 1;
    this.c4PanX = 0;
    this.c4PanY = 0;
    this.c4Pointer = null;
  }

  zoomC4(factor: number, pivotX = 0, pivotY = 0): void {
    const zoom = Math.max(1, Math.min(8, this.c4Zoom * factor));
    const ratio = zoom / this.c4Zoom;
    this.c4PanX = pivotX - (pivotX - this.c4PanX) * ratio;
    this.c4PanY = pivotY - (pivotY - this.c4PanY) * ratio;
    this.c4Zoom = zoom;
    if (zoom === 1) this.fitC4();
  }

  wheelC4(event: WheelEvent): void {
    event.preventDefault();
    const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.zoomC4(event.deltaY < 0 ? 1.15 : 1 / 1.15,
      event.clientX - bounds.left - bounds.width / 2, event.clientY - bounds.top - bounds.height / 2);
  }

  startC4Pan(event: PointerEvent): void {
    if (event.button !== 0 || this.c4Pointer) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.c4Pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  moveC4Pan(event: PointerEvent): void {
    if (this.c4Pointer?.id !== event.pointerId) return;
    this.c4PanX += event.clientX - this.c4Pointer.x;
    this.c4PanY += event.clientY - this.c4Pointer.y;
    this.c4Pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  endC4Pan(event: PointerEvent): void {
    if (this.c4Pointer?.id !== event.pointerId) return;
    const viewport = event.currentTarget as HTMLElement;
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    this.c4Pointer = null;
  }

  readonly cajaNodes = ['caja-1', 'caja-2'];
  instances: OpsInstance[] = [];
  lastUpdated: Date | null = null;
  topologyError = '';
  streamStatus = 'Conectando';
  streamError = '';
  entries: OpsTimelineEntry[] = [];
  chaosToken = '';
  chaosBusy = false;
  chaosError = '';
  chaosMessage = '';
  killedTarget = '';
  revivedTarget = '';
  waitingForLeader = false;
  elapsedMs = 0;
  failoverMs: number | null = null;
  intentos: number | null = 1000;
  tickets: number | null = 50;
  experimentBusy = false;
  experimentError = '';
  result: OpsContentionResult | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.ionViewWillLeave();
      this.leave$.complete();
    });
  }

  get leader(): OpsInstance | undefined {
    const leaders = this.instances.filter(instance => instance.healthy && instance.role === 'leader');
    return leaders.length === 1 ? leaders[0] : undefined;
  }

  get topologyFresh(): boolean {
    return !!this.lastUpdated && !this.topologyError && Date.now() - this.lastUpdated.getTime() < 5000;
  }

  get validExperiment(): boolean {
    return this.intentos !== null && Number.isInteger(this.intentos) && this.intentos >= 1 && this.intentos <= 2000 &&
      this.tickets !== null && Number.isInteger(this.tickets) && this.tickets >= 1 && this.tickets <= 500;
  }

  get otherCount(): number {
    return this.result ? Object.values(this.result.otros).reduce((total, count) => total + count, 0) : 0;
  }

  get correctResult(): boolean {
    return !!this.result && this.result.correcto && this.result.aprobados === this.result.tickets &&
      this.result.saldoFinal === 0 && Object.keys(this.result.otros).length === 0 && this.result.invariantes.ok !== false;
  }

  instance(nodeId: string): OpsInstance | undefined {
    return this.instances.find(instance => instance.nodeId === nodeId);
  }

  seconds(milliseconds: number): string {
    return (milliseconds / 1000).toFixed(1).replace('.', ',');
  }

  ionViewWillEnter(): void {
    if (this.active) return;
    this.active = true;
    this.topologyError = this.lastUpdated ? 'Actualizando la última lectura…' : '';
    this.streamStatus = 'Conectando';
    timer(0, 1000).pipe(
      exhaustMap(() => this.ops.topology().pipe(catchError(error => {
        this.topologyError = this.feedback(error);
        return this.isAuthError(error) ? throwError(() => error) : of(null);
      }))),
      takeUntil(this.leave$), takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: topology => { if (topology) this.receiveTopology(topology); },
      error: () => { this.ionViewWillLeave(); }
    });
    this.ops.events(() => {
      this.streamStatus = 'Conectado';
      this.streamError = '';
    }).pipe(
      retry({ resetOnSuccess: true, delay: (error, count) => {
        this.streamError = this.feedback(error);
        const delayMs = Math.min(1000 * 2 ** Math.min(count - 1, 5), 30000);
        this.streamStatus = this.isAuthError(error) ? 'Acceso denegado' : `Reconectando en ${delayMs / 1000} s`;
        return this.isAuthError(error) ? throwError(() => error) : timer(delayMs);
      } }),
      takeUntil(this.leave$), takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: event => {
        this.entries = [{ key: ++this.sequence, at: new Date(event.at), message: event.message }, ...this.entries].slice(0, 100);
      },
      error: error => { this.streamError = this.feedback(error); }
    });
    timer(0, 100).pipe(takeUntil(this.leave$), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.waitingForLeader && this.killStartedAt !== null) this.elapsedMs = performance.now() - this.killStartedAt;
    });
  }

  ionViewWillLeave(): void {
    this.c4ViewerOpen = false;
    this.fitC4();
    this.active = false;
    this.chaosToken = '';
    if (this.experimentBusy) this.experimentError = 'Se dejó de esperar la respuesta al salir. El experimento puede continuar en el servidor; su resultado no está confirmado.';
    this.leave$.next();
    void this.pendingAlert?.dismiss(undefined, 'cancel');
    if (this.waitingForLeader) this.chaosMessage = 'Medición interrumpida al salir. Consulte la topología antes de continuar.';
    this.waitingForLeader = false;
    this.killStartedAt = null;
  }

  async killLeader(): Promise<void> {
    const leader = this.leader;
    if (!this.active || this.chaosBusy || this.waitingForLeader || this.killedTarget || !this.topologyFresh || !leader || !this.chaosToken.trim()) return;
    this.chaosBusy = true;
    this.chaosError = '';
    try {
      const alert = await this.alerts.create({
        header: 'Tumbar al líder de caja',
        message: `¿Tumbar ${leader.nodeId}? Se interrumpirá el contenedor y se medirá la elección de un nuevo líder.`,
        buttons: [{ text: 'Cancelar', role: 'cancel' }, { text: 'Tumbar al líder', role: 'confirm' }]
      });
      if (!this.active) { this.chaosBusy = false; return; }
      this.pendingAlert = alert;
      await alert.present();
      const confirmation = await alert.onDidDismiss();
      this.pendingAlert = null;
      if (confirmation.role !== 'confirm' || !this.active || !this.chaosToken.trim()) { this.chaosBusy = false; return; }
      const currentLeader = this.leader;
      if (!this.topologyFresh || !currentLeader || currentLeader.nodeId !== leader.nodeId || currentLeader.epoch !== leader.epoch) {
        this.chaosBusy = false;
        this.chaosError = 'La topología cambió durante la confirmación. Revise el líder actual y vuelva a confirmar.';
        return;
      }
      this.killedTarget = leader.nodeId;
      this.killedEpoch = leader.epoch;
      this.revivedTarget = '';
      this.failoverMs = null;
      this.observedFailoverMs = null;
      this.elapsedMs = 0;
      this.chaosMessage = '';
      this.killAccepted = false;
      this.killStartedAt = performance.now();
      this.waitingForLeader = true;
      this.ops.chaos({ action: 'kill', target: leader.nodeId }, this.chaosToken.trim()).pipe(
        takeUntil(this.leave$), takeUntilDestroyed(this.destroyRef), finalize(() => { this.chaosBusy = false; })
      ).subscribe({
        next: () => {
          this.killAccepted = true;
          this.finishFailover();
        },
        error: error => {
          this.waitingForLeader = false;
          this.killStartedAt = null;
          if (error instanceof HttpErrorResponse && [400, 401, 403].includes(error.status)) this.killedTarget = '';
          this.chaosError = this.feedback(error, true);
          this.chaosMessage = this.killedTarget ? 'No se confirmó la acción. Compruebe el estado; puede usar Revivir para recuperar el contenedor.' : '';
        }
      });
    } catch {
      this.chaosBusy = false;
      this.chaosError = 'No se pudo abrir la confirmación. La acción no se envió.';
    }
  }

  revive(): void {
    if (!this.active || this.chaosBusy || !this.killedTarget || !this.chaosToken.trim()) return;
    const target = this.killedTarget;
    this.chaosBusy = true;
    this.chaosError = '';
    // Permitir recuperar la caja incluso si el failover no llegó a completarse.
    if (this.waitingForLeader) {
      this.waitingForLeader = false;
      this.killStartedAt = null;
      this.chaosMessage = 'Medición interrumpida al solicitar la recuperación del contenedor.';
    }
    this.ops.chaos({ action: 'start', target }, this.chaosToken.trim()).pipe(
      takeUntil(this.leave$), takeUntilDestroyed(this.destroyRef), finalize(() => { this.chaosBusy = false; })
    ).subscribe({
      next: () => {
        this.revivedTarget = target;
        this.chaosMessage = `Inicio aceptado para ${target}. Esperando que la topología confirme su regreso como SEGUIDOR.`;
      },
      error: error => { this.chaosError = this.feedback(error, true); }
    });
  }

  launchExperiment(): void {
    if (!this.active || this.experimentBusy) return;
    this.experimentError = '';
    if (!this.validExperiment || !this.chaosToken.trim()) {
      this.experimentError = 'Ingrese el token y números enteros: de 1 a 2.000 intentos y de 1 a 500 tickets.';
      return;
    }
    this.result = null;
    this.experimentBusy = true;
    this.ops.contention({ intentos: this.intentos ?? 1000, tickets: this.tickets ?? 50 }, this.chaosToken.trim()).pipe(
      takeUntil(this.leave$), takeUntilDestroyed(this.destroyRef), finalize(() => { this.experimentBusy = false; })
    ).subscribe({
      next: result => { this.result = result; },
      error: error => {
        this.experimentError = this.feedback(error, true);
        if (error instanceof HttpErrorResponse && error.status === 409) {
          this.experimentError += ' Ya hay un experimento en curso. Espere a que termine antes de lanzar otro.';
        } else if (!(error instanceof HttpErrorResponse) || error.status === 0 || error.status >= 500) {
          this.experimentError += ' El resultado no está confirmado; el experimento puede seguir ejecutándose en el servidor.';
        }
      }
    });
  }

  private receiveTopology(topology: OpsTopology): void {
    this.instances = topology.services.find(service => service.service === 'caja')?.instances ?? [];
    this.lastUpdated = new Date();
    this.topologyError = '';
    const leader = this.leader;
    if (this.waitingForLeader && this.killStartedAt !== null && this.observedFailoverMs === null &&
      leader && leader.nodeId !== this.killedTarget && leader.epoch !== null &&
      (this.killedEpoch === null || leader.epoch > this.killedEpoch)) {
      this.observedFailoverMs = performance.now() - this.killStartedAt;
      this.finishFailover();
    }
    const revived = this.instance(this.revivedTarget);
    if (this.killedTarget && revived?.healthy && revived.role === 'follower') {
      this.chaosMessage = `${revived.nodeId} volvió como SEGUIDOR · epoch ${revived.epoch ?? '—'}.`;
      this.killedTarget = '';
    }
  }

  private finishFailover(): void {
    if (!this.killAccepted || this.observedFailoverMs === null) return;
    this.failoverMs = this.observedFailoverMs;
    this.elapsedMs = this.failoverMs;
    this.waitingForLeader = false;
    this.killStartedAt = null;
  }

  private isAuthError(error: unknown): boolean {
    return error instanceof HttpErrorResponse && [401, 403].includes(error.status);
  }

  private feedback(error: unknown, chaos = false): string {
    const message = apiErrorMessage(error, 'Se interrumpió la comunicación con el gateway. Reintente cuando vuelva a estar disponible.');
    if (chaos && this.isAuthError(error)) return `${message} Verifique el rol admin y el token de caos.`;
    return error instanceof Error && error.name === 'TimeoutError' ? 'El gateway no respondió a tiempo. La lectura anterior puede estar obsoleta.' : message;
  }
}
