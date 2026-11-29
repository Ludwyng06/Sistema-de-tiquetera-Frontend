import { newRequestKey } from './api-feedback';
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Orden } from '../interfaces/orden.interface';
import { Comida } from '../interfaces/comida.interface';
import { Producto } from '../interfaces/producto.interface';
import { CreateOrdenDto, UpdateOrdenEstadoDto } from '../interfaces/orden.interface';

@Injectable({
  providedIn: 'root'
})
export class OrdenesService {

  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/ordenes`;
  private comidasUrl = `${environment.apiUrl}/comidas`;
  private productosUrl = `${environment.apiUrl}/productos`;

  // --- Órdenes ---

  // Obtener todas las órdenes. Se incluyen cabeceras para evitar el caché del navegador.
  getOrdenes(): Observable<Orden[]> {
    const headers = new HttpHeaders({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    return this.http.get<Orden[]>(this.apiUrl, { headers });
  }

  // Obtener el detalle de una orden
  getOrden(id: string): Observable<Orden> {
    const headers = new HttpHeaders({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    return this.http.get<Orden>(`${this.apiUrl}/${id}`, { headers });
  }

  // Crear una nueva orden
  createOrden(orden: CreateOrdenDto, key: string = newRequestKey()): Observable<Orden> {
    return this.http.post<Orden>(this.apiUrl, orden, { headers: { 'Idempotency-Key': key } });
  }

  // Actualizar el estado de una orden
  updateOrdenEstado(id: string, estadoId: string): Observable<Orden> {
    return this.http.patch<Orden>(`${this.apiUrl}/${id}/estado`, { estadoid: estadoId });
  }

  // --- Estados de Orden ---

  // Obtener los estados de orden desde el backend
  getEstadosOrden(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/estados`);
  }

  // --- Productos y Comidas (auxiliares para crear/editar órdenes) ---

  // Obtener comidas (filtrando opcionalmente por tipo: 'Bandeja' o 'Sopa')
  getComidas(tipo?: 'Bandeja' | 'Sopa'): Observable<Comida[]> {
    let params = new HttpParams();
    if (tipo) {
      params = params.set('tipo', tipo);
    }
    return this.http.get<Comida[]>(this.comidasUrl, { params });
  }

  getComidaById(id: string): Observable<Comida> {
    return this.http.get<Comida>(`${this.comidasUrl}/${id}`);
  }

  // Obtener todos los productos (para el buscador de adicionales)
  getProductos(): Observable<Producto[]> {
    return this.http.get<Producto[]>(this.productosUrl);
  }

  // Obtener los productos más vendidos
  getTopProductosVendidos(limit: number = 5): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/ordenes/top-productos`, {
      params: new HttpParams().set('limit', limit.toString())
    });
  }
}
