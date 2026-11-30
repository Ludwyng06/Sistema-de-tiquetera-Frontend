import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { OpsChaosRequest, OpsService } from '../../interfaces/ops.interface';

@Component({
  selector: 'app-ops-service-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <article class="service rt-card">
      <h3>{{ service.service }}</h3>
      <p>{{ responsibility }}</p>
      <p class="concept"><strong>Concepto distribuido:</strong> {{ concept }}</p>
      <p class="rt-empty" *ngIf="!service.instances.length">Sin instancias reportadas.</p>
      <section *ngFor="let node of service.instances; trackBy: trackNode" class="node"
        [class.leader]="service.service === 'caja' && node.role === 'leader'"
        [class.changed]="highlightedNode === node.nodeId">
        <div class="node-heading">
          <strong>{{ node.nodeId }}</strong>
          <span class="rt-chip" [class.rt-chip--confirmada]="node.healthy" [class.rt-chip--cancelada]="!node.healthy" [class.good]="node.healthy" [class.bad]="!node.healthy">{{ node.healthy ? '● Sana' : '● Caída' }}</span>
        </div>
        <p class="role">{{ node.role === 'leader' ? '★ Líder' : node.role === 'follower' ? 'Seguidor' : 'Réplica' }}
          <strong *ngIf="service.service === 'caja'"> · epoch {{ node.epoch ?? '—' }}</strong>
        </p>
        <dl>
          <div><dt>Circuito</dt><dd [class.bad]="node.circuit === 'open'">{{ circuitLabels[node.circuit] }}</dd></div>
          <div><dt>RPS</dt><dd>{{ node.rps | number:'1.0-1' }}</dd></div>
          <div><dt>p95</dt><dd>{{ node.p95ms | number:'1.0-1' }} ms</dd></div>
        </dl>
        <div class="actions" [attr.aria-label]="'Caos para ' + node.nodeId">
          <button class="rt-btn rt-btn--ghost" *ngFor="let action of actions" type="button" [class.kill]="action.action === 'kill'"
            [disabled]="!chaosEnabled || busy" (click)="chaos.emit({ action: action.action, target: node.nodeId })"
            [attr.aria-label]="action.label + ' ' + node.nodeId">{{ action.label }}</button>
        </div>
      </section>
    </article>
  `,
  styleUrls: ['./service-card.component.scss']
})
export class OpsServiceCardComponent {
  @Input({ required: true }) service!: OpsService;
  @Input() responsibility = '';
  @Input() concept = '';
  @Input() highlightedNode = '';
  @Input() chaosEnabled = false;
  @Input() busy = false;
  @Output() chaos = new EventEmitter<OpsChaosRequest>();
  readonly circuitLabels = { closed: 'Cerrado', open: 'Abierto', 'half-open': 'Medio abierto' };
  readonly actions: { action: OpsChaosRequest['action']; label: string }[] = [
    { action: 'kill', label: 'Matar' }, { action: 'stop', label: 'Detener' },
    { action: 'pause', label: 'Pausar' }, { action: 'unpause', label: 'Reanudar' }, { action: 'start', label: 'Iniciar' }
  ];
  trackNode(_index: number, node: { nodeId: string }): string { return node.nodeId; }
}
