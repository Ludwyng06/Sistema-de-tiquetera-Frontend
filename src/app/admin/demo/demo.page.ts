import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { AlertController, IonicModule } from '@ionic/angular';
import { Subject, catchError, exhaustMap, finalize, of, retry, takeUntil, throwError, timer } from 'rxjs';
import { OpsContentionResult, OpsEvent, OpsInstance, OpsTimelineEntry, OpsTopology } from '../../interfaces/ops.interface';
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
  private failoverAttempt: { nodeId: string; epoch: number | null; at: number } | null = null;
  private failoverLeaderId: string | null = null;
  serverFailoverMs: number | null = null;
  viewFailoverMs: number | null = null;
  private readonly numericFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
  private readonly secondsFormat = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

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
    return this.secondsFormat.format(milliseconds / 1000);
  }

  formatNumber(value: number | null | undefined): string {
    return value === null || value === undefined || !Number.isFinite(value) ? '—' : this.numericFormat.format(value);
  }

  private receiveEvent(event: OpsEvent): void {
    let message = event.message;
    if (event.type === 'leader_changed') {
      message = `${event.nodeId} es el nuevo líder (epoch ${this.formatNumber(event.epoch)})`;
      if (typeof event.durationMs === 'number' && Number.isFinite(event.durationMs) && event.durationMs >= 0) {
        message += ` en ${this.seconds(event.durationMs)} s (servidor)`;
        const attempt = this.failoverAttempt;
        if (attempt && event.service === 'caja' && Date.parse(event.at) >= attempt.at &&
          event.nodeId !== attempt.nodeId && (this.failoverLeaderId === null || event.nodeId === this.failoverLeaderId) &&
          typeof event.epoch === 'number' && Number.isFinite(event.epoch) &&
          (attempt.epoch === null || event.epoch > attempt.epoch) && this.serverFailoverMs === null) {
          this.serverFailoverMs = event.durationMs;
          this.failoverLeaderId = event.nodeId;
          this.finishFailover();
        }
      }
    } else if (event.type === 'queue_backlog') {
      message = message.replace(/(cocina\.pedidos: )(\d+)( pedidos pendientes)/,
        (_match, prefix: string, count: string, suffix: string) => `${prefix}${this.formatNumber(Number(count))}${suffix}`);
    }
    this.entries = [{ key: ++this.sequence, at: new Date(event.at), message }, ...this.entries].slice(0, 100);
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
        this.streamStatus = this.isAuthError(error) ? 'Acceso denegado' : `Reconectando en ${this.formatNumber(delayMs / 1000)} s`;
        return this.isAuthError(error) ? throwError(() => error) : timer(delayMs);
      } }),
      takeUntil(this.leave$), takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: event => this.receiveEvent(event),
      error: error => { this.streamError = this.feedback(error); }
    });
    timer(0, 100).pipe(takeUntil(this.leave$), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.waitingForLeader && this.killStartedAt !== null) this.elapsedMs = performance.now() - this.killStartedAt;
    });
  }

  ionViewWillLeave(): void {
    this.active = false;
    this.chaosToken = '';
    if (this.experimentBusy) this.experimentError = 'Se dejó de esperar la respuesta al salir. El experimento puede continuar en el servidor; su resultado no está confirmado.';
    this.leave$.next();
    void this.pendingAlert?.dismiss(undefined, 'cancel');
    if (this.waitingForLeader) this.chaosMessage = 'Medición interrumpida al salir. Consulte la topología antes de continuar.';
    this.waitingForLeader = false;
    this.killStartedAt = null;
    this.failoverAttempt = null;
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
      this.serverFailoverMs = null;
      this.viewFailoverMs = null;
      this.failoverLeaderId = null;
      this.failoverAttempt = { nodeId: leader.nodeId, epoch: leader.epoch, at: Date.now() };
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
          this.failoverAttempt = null;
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
    this.failoverAttempt = null;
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
    if (this.failoverAttempt && this.killStartedAt !== null && this.observedFailoverMs === null &&
      leader && leader.nodeId !== this.failoverAttempt.nodeId && leader.epoch !== null &&
      (this.failoverLeaderId === null || leader.nodeId === this.failoverLeaderId) &&
      (this.killedEpoch === null || leader.epoch > this.killedEpoch)) {
      this.observedFailoverMs = performance.now() - this.killStartedAt;
      this.failoverLeaderId = leader.nodeId;
      this.finishFailover();
    }
    const revived = this.instance(this.revivedTarget);
    if (this.killedTarget && revived?.healthy && revived.role === 'follower') {
      this.chaosMessage = `${revived.nodeId} volvió como SEGUIDOR · epoch ${this.formatNumber(revived.epoch)}.`;
      this.killedTarget = '';
    }
  }

  private finishFailover(): void {
    if (!this.killAccepted || (this.serverFailoverMs === null && this.observedFailoverMs === null)) return;
    this.viewFailoverMs = this.observedFailoverMs;
    this.failoverMs = this.serverFailoverMs ?? this.observedFailoverMs;
    if (this.failoverMs === null) return;
    this.elapsedMs = this.failoverMs;
    this.waitingForLeader = false;
    // Keep the start until topology confirms, even when SSE arrives first.
    if (this.observedFailoverMs !== null) this.killStartedAt = null;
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
