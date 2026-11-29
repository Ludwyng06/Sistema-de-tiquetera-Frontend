import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

// Adaptada para coincidir con la entidad del backend
export interface Tiquetera {
  id: string;
  cliente_id: string;
  cliente?: {
    id: string;
    nombre: string;
    email: string;
  };
  saldoInicial: number; // Cantidad inicial de tickets/comidas
  saldoDisponible: number; // Tickets/comidas restantes
  total_asignado: number; // Total de tickets/comidas asignados a lo largo del tiempo
  usados: number; // Tickets/comidas consumidos
  pendientes: number;
  activo: boolean;
  estado: string;
  price?: number; // Precio pagado por la tiquetera (opcional)
  fechaVencimiento?: Date;
  fechaCreacion: Date;
  fechaActualizacion: Date;
}

// Adaptada para coincidir con MovimientoTiquetera del backend
export interface MovimientoTiquetera {
  id: string;
  tiquetera_id: string;
  tipo: 'carga' | 'consumo' | 'ajuste';
  monto: number; // Cantidad de tickets/comidas agregados o consumidos
  saldoAnterior: number; // Tickets/comidas antes de la operación
  saldoNuevo: number; // Tickets/comidas después de la operación
  pedido_id?: string;
  descripcion?: string;
  usuario_id?: string;
  fecha: Date;
  // Propiedades extendidas para visualización
  clienteNombre?: string;
}

// DTO para crear transacciones/movimientos
export interface CreateMovimientoDto {
  monto: number; // Cantidad de tickets/comidas a agregar o consumir
  descripcion?: string;
  referencia?: string;
  tiquetera_id?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TiqueteraService {
  private apiUrl = `${environment.apiUrl}/tiqueteras`;
  
  constructor(private http: HttpClient) { }

  // Obtener todas las tiqueteras
  getTiqueteras(): Observable<Tiquetera[]> {
    return this.http.get<Tiquetera[]>(this.apiUrl);
  }

  // Obtener tiqueteras por ID de cliente
  getTiqueterasByCliente(clienteId: string): Observable<Tiquetera[]> {
    return this.http.get<Tiquetera[]>(`${this.apiUrl}/cliente/${clienteId}`);
  }

  // Obtener tiquetera por ID
  getTiqueteraById(id: string): Observable<Tiquetera> {
    return this.http.get<Tiquetera>(`${this.apiUrl}/${id}`);
  }

  // Crear nueva tiquetera
  createTiquetera(createTiqueteraDto: {
    cliente_id: string;
    saldoInicial: number; // Cantidad de tickets/comidas
    fechaVencimiento?: Date;
    activa?: boolean;
  }): Observable<Tiquetera> {
    return this.http.post<Tiquetera>(this.apiUrl, createTiqueteraDto);
  }

  // Actualizar tiquetera
  updateTiquetera(id: string, updateTiqueteraDto: {
    fechaVencimiento?: Date;
    activa?: boolean;
  }): Observable<Tiquetera> {
    return this.http.patch<Tiquetera>(`${this.apiUrl}/${id}`, updateTiqueteraDto);
  }

  // Eliminar/desactivar tiquetera
  removeTiquetera(id: string): Observable<Tiquetera> {
    return this.http.delete<Tiquetera>(`${this.apiUrl}/${id}`);
  }

  // Cargar tickets a tiquetera
  cargarSaldo(id: string, data: CreateMovimientoDto, key: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/cargar`, data, { headers: { 'Idempotency-Key': key } });
  }

  // Validar si se puede hacer un consumo
  validarConsumo(id: string, monto: number): Observable<{
    valido: boolean;
    mensaje: string;
    saldoDisponible: number;
  }> {
    return this.http.post<any>(`${this.apiUrl}/${id}/validar-consumo`, { monto });
  }

  // Registrar consumo
  registrarConsumo(id: string, data: CreateMovimientoDto, key: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/consumir`, { monto: data.monto, descripcion: data.descripcion, ordenId: data.referencia || undefined }, { headers: { 'Idempotency-Key': key } });
  }

  // Obtener historial de movimientos
  getMovimientos(id: string): Observable<MovimientoTiquetera[]> {
    return this.http.get<MovimientoTiquetera[]>(`${this.apiUrl}/${id}/movimientos`);
  }

  // Buscar tiqueteras por término de búsqueda (nombre, email, id, etc.)
  buscarTiqueteras(termino: string): Observable<Tiquetera[]> {
    if (!termino.trim()) {
      return new Observable(subscriber => {
        subscriber.next([]);
        subscriber.complete();
      });
    }
    return this.http.get<Tiquetera[]>(`${this.apiUrl}/buscar/${termino}`);
  }

  // Obtener tiqueteras creadas en una fecha específica
  getTiqueterasPorFecha(fecha: string): Observable<Tiquetera[]> {
    const fechaFormateada = new Date(fecha).toISOString().split('T')[0]; // YYYY-MM-DD
    return this.http.get<Tiquetera[]>(`${this.apiUrl}/fecha/${fechaFormateada}`);
  }

}
