import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Usuario, CreateUsuarioDto, UpdateUsuarioDto } from '../interfaces/usuario.interface';

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {
  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) { }

  getUsuarios(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.apiUrl);
  }

  getUsuarioById(id: string): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/${id}`);
  }

  createUsuario(usuario: CreateUsuarioDto): Observable<Usuario> {
    // Crear el payload con la estructura esperada por el backend
    const payload = {
      nombre: usuario.nombre,
      usuario: usuario.usuario,
      contrasena: usuario.contrasena,
      rol: usuario.rol, // El backend para crear espera 'rol'
      cedula: usuario.cedula || '',
      pin: usuario.pin || ''
    };
    return this.http.post<Usuario>(this.apiUrl, payload);
  }

  updateUsuario(id: string, usuario: UpdateUsuarioDto): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.apiUrl}/${id}`, usuario);
  }

  deleteUsuario(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // Obtener solo usuarios con rol mesero y cajero
  getUsuariosMeseroCajero(): Observable<Usuario[]> {
    return this.getUsuarios().pipe(
      map(usuarios => usuarios.filter(usuario => 
        usuario.rol === 'mesero' || usuario.rol === 'cajero'
      ))
    );
  }

  // Obtener usuarios por rol específico
  getUsuariosByRole(role: 'mesero' | 'cajero'): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(`${this.apiUrl}/role/${role}`);
  }
} 