import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { OpsChaosRequest, OpsService } from '../../interfaces/ops.interface';

@Component({
  selector: 'app-ops-service-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <article class="service">
      <h3>{{ service.service }}</h3>
      <p>{{ responsibility }}</p>
      <p class="concept"><strong>Concepto distribuido:</strong> {{ concept }}</p>
      <p *ngIf="!service.instances.length">Sin instancias reportadas.</p>
      <section *ngFor="let node of service.instances; trackBy: trackNode" class="node"
        [class.leader]="service.service === 'caja' && node.role === 'leader'"
        [class.changed]="highlightedNode === node.nodeId">
        <div class="node-heading">
          <strong>{{ node.nodeId }}</strong>
          <span [class.good]="node.healthy" [class.bad]="!node.healthy">{{ node.healthy ? '● Sana' : '● Caída' }}</span>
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
          <button *ngFor="let action of actions" type="button" [class.kill]="action.action === 'kill'"
            [disabled]="!chaosEnabled || busy" (click)="chaos.emit({ action: action.action, target: node.nodeId })"
            [attr.aria-label]="action.label + ' ' + node.nodeId">{{ action.label }}</button>
        </div>
      </section>
    </article>
  `,
  styles: [`
    :host { display:block; height:100%; } .service { height:100%; background:#fff; color:#13243a; border:2px solid #bdcddd; border-radius:16px; padding:22px; }
    h3 { font-size:1.8rem; margin:0 0 12px; } p { line-height:1.5; } .concept { background:#edf3fc; padding:12px; border-radius:8px; }
    .node { margin-top:18px; padding:16px; border:2px solid #c0cddd; border-radius:10px; background:#f7f9fc; }
    .leader { border:3px solid #946000; background:#fff8df; } .changed { animation:leader-change 1s ease-out 3; }
    .node-heading { display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; } strong { overflow-wrap:anywhere; }
    .good { color:#11603c; font-weight:800; } .bad { color:#a31b26; font-weight:800; } .role { margin:10px 0; }
    dl { display:flex; flex-wrap:wrap; gap:18px; margin:12px 0; } dt { font-size:1rem; color:#45536a; } dd { margin:4px 0; font-size:1.2rem; font-weight:700; }
    .actions { display:flex; flex-wrap:wrap; gap:8px; } button { background:#e4ecf8; color:#163a6c; border:1px solid #5a7397; border-radius:7px; padding:10px 12px; min-height:44px; font:inherit; cursor:pointer; }
    .kill { color:#981b26; border-color:#981b26; background:#fff1f1; } button:disabled { opacity:.5; cursor:not-allowed; } button:focus-visible { outline:3px solid #174fa1; outline-offset:3px; }
    @keyframes leader-change { 50% { box-shadow:0 0 0 7px #e7b543; } } @media(prefers-reduced-motion:reduce) { .changed { animation:none; outline:4px solid #946000; } }
    @media (min-width:992px) { :host, .service, .node { min-width:0; box-sizing:border-box; } .service { overflow-wrap:anywhere; } }
  `]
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
