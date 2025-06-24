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
  cargarSaldo(id: string, data: CreateMovimientoDto): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/cargar`, data);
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
  registrarConsumo(id: string, data: CreateMovimientoDto): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/consumir`, data);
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

  // Para pruebas: Obtener tiqueteras simuladas
  getTiqueterasMock(): Tiquetera[] {
    return [
      {
        id: '1',
        cliente_id: 'cliente-id',
        cliente: {
          id: 'cliente-id',
          nombre: 'Juan Pérez',
          email: 'juan@example.com'
        },
        saldoInicial: 30, // 30 tickets/comidas
        saldoDisponible: 12, // 12 tickets/comidas restantes
        total_asignado: 30,
        usados: 18, // 18 tickets/comidas consumidos
        pendientes: 0,
        activo: true,
        estado: 'activa',
        price: 100,
        fechaVencimiento: new Date('2024-10-01'),
        fechaCreacion: new Date('2023-10-01'),
        fechaActualizacion: new Date('2023-10-01')
      },
      {
        id: '2',
        cliente_id: 'cliente-id-2',
        cliente: {
          id: 'cliente-id-2',
          nombre: 'María López',
          email: 'maria@example.com'
        },
        saldoInicial: 30, // 30 tickets/comidas
        saldoDisponible: 30, // 30 tickets/comidas restantes
        total_asignado: 30,
        usados: 0, // 0 tickets/comidas consumidos
        pendientes: 0,
        activo: true,
        estado: 'activa',
        price: 100,
        fechaVencimiento: new Date('2024-09-15'),
        fechaCreacion: new Date('2023-09-15'),
        fechaActualizacion: new Date('2023-09-15')
      }
    ];
  }

  // Obtener movimientos simulados
  getMovimientosMock(tiqueteraId: string): MovimientoTiquetera[] {
    const fechaActual = new Date();
    const mesActual = fechaActual.getMonth();
    const añoActual = fechaActual.getFullYear();
    
    return [
      {
        id: 't1',
        tiquetera_id: tiqueteraId,
        tipo: 'carga',
        monto: 30, // Carga inicial de 30 tickets/comidas
        saldoAnterior: 0,
        saldoNuevo: 30,
        descripcion: 'Carga inicial de tickets',
        usuario_id: 'admin-id',
        fecha: new Date(añoActual, mesActual - 1, 1) // Mes pasado
      },
      {
        id: 't2',
        tiquetera_id: tiqueteraId,
        tipo: 'consumo',
        monto: -1, // Consumo de 1 ticket (18/12/2024)
        saldoAnterior: 30,
        saldoNuevo: 29,
        pedido_id: 'orden-id-1',
        usuario_id: 'cajero-id',
        fecha: new Date('2024-12-18')
      },
      {
        id: 't3',
        tiquetera_id: tiqueteraId,
        tipo: 'consumo',
        monto: -1, // Consumo de 1 ticket (20/12/2024)
        saldoAnterior: 29,
        saldoNuevo: 28,
        pedido_id: 'orden-id-2',
        usuario_id: 'cajero-id',
        fecha: new Date('2024-12-20')
      },
      {
        id: 't4',
        tiquetera_id: tiqueteraId,
        tipo: 'consumo',
        monto: -1, // Consumo de 1 ticket (20/12/2024)
        saldoAnterior: 28,
        saldoNuevo: 27,
        pedido_id: 'orden-id-3',
        usuario_id: 'cajero-id',
        fecha: new Date('2024-12-20')
      },
      {
        id: 't5',
        tiquetera_id: tiqueteraId,
        tipo: 'consumo',
        monto: -1, // Consumo de 1 ticket (22/12/2024)
        saldoAnterior: 27,
        saldoNuevo: 26,
        pedido_id: 'orden-id-4',
        usuario_id: 'cajero-id',
        fecha: new Date('2024-12-22')
      },
      {
        id: 't6',
        tiquetera_id: tiqueteraId,
        tipo: 'consumo',
        monto: -1, // Consumo de 1 ticket (16/12/2024)
        saldoAnterior: 26,
        saldoNuevo: 25,
        pedido_id: 'orden-id-5',
        usuario_id: 'cajero-id',
        fecha: new Date('2024-12-16')
      }
    ];
  }
} 