import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Estado } from '../interfaces/estado.interface';

@Injectable({
  providedIn: 'root'
})
export class EstadoService {
  private apiUrlEstadosMesa = `${environment.apiUrl}/estados`;
  private apiUrlEstadosOrden = `${environment.apiUrl}/ordenes/estados`;

  constructor(private http: HttpClient) { }

  // Estados para mesas
  getEstados(): Observable<Estado[]> {
    return this.http.get<Estado[]>(this.apiUrlEstadosMesa);
  }

  getEstadoById(id: string): Observable<Estado> {
    return this.http.get<Estado>(`${this.apiUrlEstadosMesa}/${id}`);
  }

  createEstado(estado: { nombre: string; descripcion?: string }): Observable<Estado> {
    return this.http.post<Estado>(this.apiUrlEstadosMesa, estado);
  }

  updateEstado(id: string, estado: { nombre: string; descripcion?: string }): Observable<Estado> {
    return this.http.patch<Estado>(`${this.apiUrlEstadosMesa}/${id}`, estado);
  }

  deleteEstado(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrlEstadosMesa}/${id}`);
  }

  // Estados para órdenes
  getEstadosOrden(): Observable<Estado[]> {
    return this.http.get<Estado[]>(this.apiUrlEstadosOrden);
  }
} 