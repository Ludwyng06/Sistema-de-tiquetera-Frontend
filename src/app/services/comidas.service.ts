import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Comida {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  tipo_comida_id?: number; 
  tipoComida?: TipoComida; 
}

export interface TipoComida {
  id: number;
  nombre: string;
  descripcion: string;
}

@Injectable({
  providedIn: 'root'
})
export class ComidasService {
  private apiUrl = '/api/comidas';

  constructor(private http: HttpClient) { }

  getComidas(): Observable<Comida[]> {
    return this.http.get<Comida[]>(this.apiUrl);
  }

  getTiposComida(): Observable<TipoComida[]> {
    return this.http.get<TipoComida[]>(this.apiUrl + '/tipos');
  }

  // Métodos para crear, editar, eliminar se pueden agregar aquí
  crearComida(comida: Partial<Comida>) {
    return this.http.post<Comida>(this.apiUrl, comida);
  }

  getComida(id: number) {
    return this.http.get<Comida>(`${this.apiUrl}/${id}`);
  }

  actualizarComida(id: number, comida: Partial<Comida>) {
    return this.http.put<Comida>(`${this.apiUrl}/${id}`, comida);
  }

  eliminarComida(id: number) {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  crearTipoComida(tipo: { nombre: string; descripcion?: string }) {
    return this.http.post<any>(`${this.apiUrl}/tipos`, tipo);
  }

  getTipoComida(id: number) {
    return this.http.get<any>(`${this.apiUrl}/tipos/${id}`);
  }

  actualizarTipoComida(id: number, tipo: { nombre: string; descripcion?: string }) {
    return this.http.put<any>(`${this.apiUrl}/tipos/${id}`, tipo);
  }

  eliminarTipoComida(id: number) {
    return this.http.delete<any>(`${this.apiUrl}/tipos/${id}`);
  }
} 