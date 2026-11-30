import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { OpsInvariants } from '../../interfaces/ops.interface';

@Component({
  selector: 'app-ops-invariants', standalone: true, imports: [CommonModule],
  template: `
    <section aria-labelledby="invariants-heading" [attr.aria-busy]="loading">
      <h2 id="invariants-heading">Invariantes</h2>
      <p>Correctitud después de cada experimento. El valor esperado es cero.</p>
      <button type="button" [disabled]="loading" (click)="verify.emit()">{{ loading ? 'Verificando…' : 'Verificar' }}</button>
      <p *ngIf="error" class="bad" role="alert">{{ error }}</p>
      <div *ngIf="result as data" aria-live="polite">
        <p [class.good]="data.ok" [class.bad]="!data.ok"><strong>{{ data.ok ? '✓ Verificación global correcta' : '✕ Verificación global fallida' }}</strong></p>
        <p *ngIf="checkedAt">Consulta: {{ checkedAt | date:'HH:mm:ss' }}</p>
        <ul>
          <li *ngFor="let item of items" [class.good]="data[item.key] === 0" [class.bad]="data[item.key] !== 0">
            <span>{{ data[item.key] === 0 ? '✓' : '✕' }} {{ item.label }}</span><strong>{{ data[item.key] }}</strong>
          </li>
        </ul>
      </div>
      <p *ngIf="!result && !loading && !error">Todavía no se ha verificado.</p>
    </section>
  `,
  styles: [`
    section { color:#13243a; background:#fff; border:2px solid #bdcddd; border-radius:16px; padding:22px; }
    h2 { margin-top:0; font-size:1.6rem; } p { line-height:1.5; } button { font:inherit; background:#174fa1; color:#fff; padding:12px 24px; border:0; border-radius:8px; cursor:pointer; min-height:48px; }
    button:disabled { opacity:.5; } button:focus-visible { outline:3px solid #174fa1; outline-offset:4px; } ul { list-style:none; padding:0; }
    li { display:flex; justify-content:space-between; gap:12px; padding:14px 0; border-top:1px solid #bdcddd; } .good { color:#11603c; } .bad { color:#a31b26; }
    @media (min-width:992px) { section { min-width:0; box-sizing:border-box; } li { flex-wrap:wrap; overflow-wrap:anywhere; } }
  `]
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
