import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { OpsTimelineEntry } from '../../interfaces/ops.interface';

@Component({
  selector: 'app-ops-timeline', standalone: true, imports: [CommonModule],
  template: `
    <section aria-labelledby="timeline-heading">
      <h2 id="timeline-heading">Línea de tiempo</h2>
      <p>Eventos SSE · más recientes primero · últimos 100 eventos</p>
      <button type="button" (click)="clearTimeline.emit()" [disabled]="!entries.length">Limpiar línea de tiempo</button>
      <p *ngIf="!entries.length">Esperando eventos del gateway…</p>
      <ol aria-label="Eventos de operaciones">
        <li *ngFor="let entry of entries; trackBy: trackEntry">
          <time [attr.datetime]="entry.at.toISOString()">{{ entry.at | date:'HH:mm:ss' }}</time>
          <span>{{ entry.message }}</span>
        </li>
      </ol>
    </section>
  `,
  styles: [`
    section { background:#fff; border:2px solid #bdcddd; border-radius:16px; padding:22px; color:#13243a; }
    h2 { margin-top:0; font-size:1.6rem; } p { color:#45536a; } ol { list-style:none; padding:0; max-height:480px; overflow:auto; }
    button { min-height:44px; padding:10px 16px; border:1px solid #4c8dff; border-radius:8px; background:#202c43; color:#c5d9ff; font:inherit; cursor:pointer; }
    button:disabled { opacity:.5; cursor:default; } button:focus-visible { outline:3px solid #4c8dff; outline-offset:3px; }
    li { display:flex; gap:18px; padding:16px 0; border-top:1px solid #bdcddd; line-height:1.5; overflow-wrap:anywhere; }
    time { color:#244a79; font-weight:700; flex-shrink:0; } @media(max-width:480px) { li { flex-direction:column; gap:4px; } }
    @media (prefers-color-scheme:dark) {
      section { color:var(--ops-text, #f1f1f1); background:var(--ops-surface, #1f1f23); border:1px solid var(--ops-border, #39393f); }
      h2 { color:var(--ops-text, #f1f1f1); } p { color:var(--ops-muted, #a0a0a8); }
      li { border-top-color:var(--ops-border, #39393f); }
      time { color:var(--ops-accent, #4c8dff); }
    }
  `]
})
export class OpsTimelineComponent {
  @Input() entries: OpsTimelineEntry[] = [];
  @Output() clearTimeline = new EventEmitter<void>();
  trackEntry(_index: number, entry: OpsTimelineEntry): number { return entry.key; }
}
