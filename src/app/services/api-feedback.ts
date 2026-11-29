import { HttpErrorResponse } from '@angular/common/http';

export function apiErrorMessage(error: unknown, fallback = 'No se pudo completar la solicitud. Intente nuevamente.'): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  const detail = Array.isArray(error.error?.message) ? error.error.message.join('. ') : error.error?.message;
  switch (error.status) {
    case 0: return 'No hay conexión con el gateway. Compruebe la conexión y reintente.';
    case 409: return `Conflicto: saldo insuficiente, datos duplicados o una operación concurrente. Actualice los datos y reintente.${detail ? ' ' + detail : ''}`;
    case 423: return 'La tiquetera está siendo utilizada por otra operación. Espere unos segundos y reintente.';
    case 429: return `Límite de solicitudes alcanzado. Espere${error.headers.get('Retry-After') ? ' ' + error.headers.get('Retry-After') + ' segundos' : ' unos segundos'} antes de reintentar.`;
    case 503: return 'Servicio temporalmente no disponible; la caja puede estar sin líder. Espere unos segundos y reintente.';
    case 401: return 'Sesión no válida o vencida. Inicie sesión nuevamente.';
    case 403: return 'No tiene permisos para realizar esta acción.';
    default: return typeof detail === 'string' ? detail : fallback;
  }
}

// Un reintento del mismo formulario conserva la clave ante respuestas perdidas.
export function newRequestKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export class PendingMutation {
  private payload = '';
  private key = '';

  keyFor(value: unknown): string {
    const payload = JSON.stringify(value);
    if (!this.key || payload !== this.payload) {
      this.payload = payload;
      this.key = newRequestKey();
    }
    return this.key;
  }

  reset(): void { this.key = ''; this.payload = ''; }
}
