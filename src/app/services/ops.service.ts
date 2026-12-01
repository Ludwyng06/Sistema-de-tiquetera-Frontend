import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Storage } from '@ionic/storage-angular';
import { Observable, defer, from, switchMap, throwError, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import { OPS_EVENT_TYPES, OpsChaosRequest, OpsContentionRequest, OpsContentionResult, OpsEvent, OpsInvariants, OpsTopology } from '../interfaces/ops.interface';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class OpsService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(Storage);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = `${environment.apiUrl.replace(/\/$/, '')}/ops`;

  topology(): Observable<OpsTopology> {
    return this.http.get<OpsTopology>(`${this.baseUrl}/topology`).pipe(timeout(5000));
  }

  invariants(): Observable<OpsInvariants> {
    return this.http.get<OpsInvariants>(`${this.baseUrl}/invariantes`).pipe(timeout(10000));
  }

  chaos(request: OpsChaosRequest, token: string): Observable<unknown> {
    return this.http.post<unknown>(`${this.baseUrl}/chaos`, request, {
      headers: { 'x-chaos-token': token }
    }).pipe(timeout(10000));
  }

  contention(request: OpsContentionRequest, token: string): Observable<OpsContentionResult> {
    // Una sola petición: el gateway ejecuta y espera todos los consumos concurrentes.
    // No reintentar automáticamente: cada ejecución crea una tiquetera nueva.
    return this.http.post<OpsContentionResult>(`${this.baseUrl}/experimentos/contencion`, request, {
      headers: { 'x-chaos-token': token }
    });
  }

  events(onOpen: () => void): Observable<OpsEvent> {
    // Se lee la misma clave y la misma instancia de Storage del interceptor JWT.
    // Cada reconexión vuelve a leer el token para no reutilizar credenciales viejas.
    return defer(() => from(this.auth.whenReady())).pipe(
      switchMap(() => from(this.storage.get('token'))),
      switchMap((token: unknown) => {
        if (typeof token !== 'string' || !token) {
          return throwError(() => new HttpErrorResponse({ status: 401, statusText: 'Sin sesión' }));
        }
        return new Observable<OpsEvent>(subscriber => {
          const source = new EventSource(`${this.baseUrl}/events?token=${encodeURIComponent(token)}`);
          const listeners = OPS_EVENT_TYPES.map(type => {
            const listener: EventListener = event => {
              try {
                if (!(event instanceof MessageEvent) || typeof event.data !== 'string') {
                  throw new Error('Evento SSE fuera del contrato.');
                }
                const data: unknown = JSON.parse(event.data);
                if (!this.isOpsEvent(data) || data.type !== type) {
                  throw new Error('Evento SSE fuera del contrato.');
                }
                subscriber.next(data);
              } catch {
                subscriber.error(new Error('El gateway envió un evento SSE no válido.'));
              }
            };
            source.addEventListener(type, listener);
            return { type, listener };
          });
          source.onopen = onOpen;
          source.onerror = () => {
            // Cerrar impide que EventSource reconecte por su cuenta: el consumidor
            // controla el backoff y puede cancelar también el temporizador RxJS.
            source.close();
            subscriber.error(new Error('Se interrumpió el flujo SSE.'));
          };
          return () => {
            source.onopen = null;
            source.onerror = null;
            for (const { type, listener } of listeners) {
              source.removeEventListener(type, listener);
            }
            source.close();
          };
        });
      })
    );
  }

  private isOpsEvent(value: unknown): value is OpsEvent {
    if (typeof value !== 'object' || value === null) { return false; }
    const event = value as Record<string, unknown>;
    return OPS_EVENT_TYPES.some(type => type === event['type']) &&
      typeof event['at'] === 'string' && Number.isFinite(Date.parse(event['at'])) &&
      ['gateway', 'menu', 'ordenes', 'tiqueteras', 'caja'].includes(String(event['service'])) &&
      typeof event['nodeId'] === 'string' && typeof event['message'] === 'string' &&
      (event['epoch'] === undefined || typeof event['epoch'] === 'number') &&
      (event['durationMs'] === undefined || typeof event['durationMs'] === 'number');
  }
}
