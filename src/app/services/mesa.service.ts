import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Estado } from '../interfaces/estado.interface';

export interface Mesa {
  id: string;
  numero: number;
  estado: Estado;
  capacidad: number;
  activa: boolean;
  zona: string;
  mesero_id?: string;
  mesero?: {
    id: string;
    nombre: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class MesaService {
  private apiUrl = `${environment.apiUrl}/mesas`;
  
  constructor(private http: HttpClient) { }

  // Obtener todas las mesas
  getMesas(): Observable<Mesa[]> {
    return this.http.get<Mesa[]>(this.apiUrl);
  }

  // Obtener mesa por ID
  getMesaById(id: string): Observable<Mesa> {
    return this.http.get<Mesa>(`${this.apiUrl}/${id}`);
  }

  // Crear mesa
  createMesa(mesaData: Partial<Mesa>): Observable<Mesa> {
    return this.http.post<Mesa>(this.apiUrl, mesaData);
  }

  // Actualizar mesa
  updateMesa(id: string, mesaData: Partial<Mesa>): Observable<Mesa> {
    return this.http.patch<Mesa>(`${this.apiUrl}/${id}`, mesaData);
  }

  // Asignar mesero a mesa
  asignarMesero(mesaId: string, meseroId: string): Observable<Mesa> {
    return this.http.patch<Mesa>(`${this.apiUrl}/${mesaId}/asignar-mesero`, { mesero_id: meseroId });
  }

  // Cambiar estado de mesa
  cambiarEstado(mesaId: string, estado: Mesa['estado']): Observable<Mesa> {
    return this.http.patch<Mesa>(`${this.apiUrl}/${mesaId}/estado`, { estado });
  }

  // Eliminar mesa
  deleteMesa(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getMesasByMesero(meseroId: string): Observable<Mesa[]> {
    return this.http.get<Mesa[]>(`${this.apiUrl}?mesero_id=${meseroId}`);
  }
} 