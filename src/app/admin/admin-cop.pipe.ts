import { formatCurrency } from '@angular/common';
import { Pipe, PipeTransform } from '@angular/core';

/** Colombian pesos with a non-breaking space after the symbol and no decimals. */
export function formatAdminCop(value: unknown): string {
  const amount = Number(value) || 0;
  return formatCurrency(amount, 'es-CO', '$', 'COP', '1.0-0').replace(/\$\s*/, '$\u00A0');
}

@Pipe({ name: 'adminCop', standalone: true })
export class AdminCopPipe implements PipeTransform {
  transform(value: unknown): string {
    return formatAdminCop(value);
  }
}
