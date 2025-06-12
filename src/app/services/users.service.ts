import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { User } from './auth.service';

export interface UserDTO {
  id?: string;
  username: string;
  password?: string;
  nombre: string;
  rol: string;
  cedula?: string;
  pin?: string;
  activo?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) { }

  getAll(): Observable<User[]> {
    return this.http.get<User[]>(this.apiUrl);
  }

  getById(id: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${id}`);
  }

  getByRole(role: string): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/role/${role}`);
  }

  create(user: UserDTO): Observable<User> {
    // Mapear al formato esperado por el backend
    const backendUser = {
      username: user.username,
      password: user.password,
      role: user.rol,
      cedula: user.cedula,
      pin: user.pin
    };
    return this.http.post<User>(this.apiUrl, backendUser);
  }

  update(id: string, user: Partial<UserDTO>): Observable<User> {
    // Mapear al formato esperado por el backend
    const backendUser = {
      password: user.password,
      role: user.rol,
      isActive: user.activo,
      cedula: user.cedula,
      pin: user.pin
    };
    return this.http.put<User>(`${this.apiUrl}/${id}`, backendUser);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // Buscar usuarios por nombre (parcial)
  searchByName(name: string): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/search?name=${encodeURIComponent(name)}`);
  }

  // Para compatibilidad con el código existente, mantenemos los métodos mock
  // pero los usuarios reales se obtendrán del backend
  getUsersMock(): User[] {
    return [
      { id: 'admin-id', username: 'admin', nombre: 'Administrador', rol: 'admin' },
      { id: 'cajero-id', username: 'cajero', nombre: 'Cajero Prueba', rol: 'cajero' },
      { id: 'mesero-id', username: 'mesero', nombre: 'Mesero Prueba', rol: 'mesero' },
      { id: 'cliente-id', username: 'cliente', nombre: 'Cliente Prueba', rol: 'cliente' },
      { id: 'cliente-id-2', username: 'cliente2', nombre: 'María López', rol: 'cliente' },
      { id: 'cliente-id-3', username: 'cliente3', nombre: 'Pedro Gómez', rol: 'cliente' }
    ];
  }

  getClientesMock(): User[] {
    return this.getUsersMock().filter(user => user.rol === 'cliente');
  }

  searchByNameMock(name: string): User[] {
    const lowerName = name.toLowerCase();
    return this.getUsersMock().filter(user => 
      user.nombre.toLowerCase().includes(lowerName)
    );
  }
} 