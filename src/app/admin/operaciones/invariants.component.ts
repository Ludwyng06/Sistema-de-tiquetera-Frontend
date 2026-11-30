import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { OpsInvariants } from '../../interfaces/ops.interface';

@Component({
  selector: 'app-ops-invariants', standalone: true, imports: [CommonModule],
  template: `
    <section class="rt-card" aria-labelledby="invariants-heading" [attr.aria-busy]="loading">
      <h2 id="invariants-heading">Invariantes</h2>
      <p>Correctitud después de cada experimento. El valor esperado es cero.</p>
      <button class="rt-btn rt-btn--primary" type="button" [disabled]="loading" (click)="verify.emit()">{{ loading ? 'Verificando…' : 'Verificar' }}</button>
      <div *ngIf="loading" class="rt-skeleton loading" aria-label="Verificando datos"></div><p *ngIf="error" class="bad" role="alert">{{ error }}</p>
      <div *ngIf="result as data" aria-live="polite">
        <p [class.good]="data.ok" [class.bad]="!data.ok"><strong>{{ data.ok ? '✓ Verificación global correcta' : '✕ Verificación global fallida' }}</strong></p>
        <p *ngIf="checkedAt">Consulta: {{ checkedAt | date:'HH:mm:ss' }}</p>
        <ul>
          <li *ngFor="let item of items" [class.good]="data[item.key] === 0" [class.bad]="data[item.key] !== 0">
            <span>{{ data[item.key] === 0 ? '✓' : '✕' }} {{ item.label }}</span><strong>{{ data[item.key] }}</strong>
          </li>
        </ul>
      </div>
      <p class="rt-empty" *ngIf="!result && !loading && !error">Todavía no se ha verificado.</p>
    </section>
  `,
  styleUrls: ['./invariants.component.scss']
})
export class OpsInvariantsComponent {
  @Input() result: OpsInvariants | null = null;
  @Input() loading = false;
  @Input() error = '';
  @Input() checkedAt: Date | null = null;
  @Output() verify = new EventEmitter<void>();
  readonly items: { key: Exclude<keyof OpsInvariants, 'ok'>; label: string }[] = [
    { key: 'tiqueterasNegativas', label: 'Tiqueteras con saldo negativo' },
    { key: 'pagosDuplicados', label: 'Pagos duplicados' },
    { key: 'ordenesSinPago', label: 'Órdenes sin pago' },
    { key: 'sagasColgadas', label: 'Sagas colgadas' }
  ];
}
