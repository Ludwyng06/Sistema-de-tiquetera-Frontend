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

  // Estados para órdenes
  getEstadosOrden(): Observable<Estado[]> {
    return this.http.get<Estado[]>(this.apiUrlEstadosOrden);
  }
} 