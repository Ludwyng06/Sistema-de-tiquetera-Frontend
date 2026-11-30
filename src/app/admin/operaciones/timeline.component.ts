import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { OpsTimelineEntry } from '../../interfaces/ops.interface';

@Component({
  selector: 'app-ops-timeline', standalone: true, imports: [CommonModule],
  template: `
    <section class="rt-card" aria-labelledby="timeline-heading">
      <h2 id="timeline-heading">Línea de tiempo</h2>
      <p>Eventos SSE · más recientes primero · últimos 100 eventos</p>
      <p class="rt-empty" *ngIf="!entries.length">Esperando eventos del gateway…</p>
      <ol aria-label="Eventos de operaciones">
        <li *ngFor="let entry of entries; trackBy: trackEntry">
          <time [attr.datetime]="entry.at.toISOString()">{{ entry.at | date:'HH:mm:ss' }}</time>
          <span>{{ entry.message }}</span>
        </li>
      </ol>
    </section>
  `,
  styleUrls: ['./timeline.component.scss']
})
export class OpsTimelineComponent {
  @Input() entries: OpsTimelineEntry[] = [];
  trackEntry(_index: number, entry: OpsTimelineEntry): number { return entry.key; }
}
