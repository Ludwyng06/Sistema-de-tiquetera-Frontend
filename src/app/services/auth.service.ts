import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, from } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { environment } from '../../environments/environment';
import { Storage } from '@ionic/storage-angular';

export interface User {
  id: string;
  username: string;
  nombre: string;
  rol: string;
  cedula?: string;
  usuario?: string;
  activo?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  pin?: string;
}

export interface AuthResponse {
  access_token: string;
  user: {
    id: string;
    username: string;
    role: string;
    nombre: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  private storageReady = false;
  private readonly initialization: Promise<void>;

  constructor(
    private http: HttpClient,
    private router: Router,
    private toastCtrl: ToastController,
    private storage: Storage
  ) {
    this.initialization = this.initStorage();
  }

  async initStorage() {
    await this.storage.create();
    this.storageReady = true;
    await this.loadStoredUser();
  }

  whenReady(): Promise<void> {
    return this.initialization;
  }

  async loadStoredUser() {
    if (!this.storageReady) {
      await this.initStorage();
    }
    
    const token = await this.storage.get('token');
    const userData = await this.storage.get('user');
    
    if (environment.production && token === 'fake-token-for-development') {
      await this.storage.remove('token');
      await this.storage.remove('user');
      return;
    }
    if (token && userData) {
      this.currentUserSubject.next(userData);
    }
  }

  login(credentials: { usuario: string; contrasena: string }): Observable<AuthResponse> {
    const backendCredentials = {
      username: credentials.usuario,
      password: credentials.contrasena
    };

    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, backendCredentials)
      .pipe(
        switchMap(response => {
          const user: User = {
            id: response.user.id,
            username: response.user.username,
            nombre: response.user.nombre,
            rol: response.user.role
          };
          // Esperar a que se guarde el token antes de emitir el resultado
          return from(this.storeAuthData({
            token: response.access_token,
            user: user
          })).pipe(
            map(() => {
              this.currentUserSubject.next(user);
              return response;
            })
          );
        }),
        catchError(async (error: HttpErrorResponse) => {
          console.error('Error en login:', error);
          console.error('Status:', error.status);
          console.error('Message:', error.message);

          let errorMessage = 'Error al iniciar sesión';
          
          if (error.status === 0) {
            errorMessage = 'No se puede conectar al servidor. Verifique su conexión a internet.';
          } else if (error.status === 401) {
            errorMessage = 'Credenciales inválidas. Verifique su usuario y contraseña.';
          } else if (error.error?.message) {
            errorMessage = error.error.message;
          }
          
          const toast = await this.toastCtrl.create({
            message: errorMessage,
            duration: 3000,
            position: 'bottom',
            color: 'danger'
          });
          toast.present();
          
          throw new Error(errorMessage);
        })
      );
  }

  loginWithPin(credentials: { cedula: string; pin: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login-pin`, credentials)
      .pipe(
        switchMap(response => {
          const user: User = {
            id: response.user.id,
            username: response.user.username,
            nombre: response.user.nombre,
            rol: response.user.role
          };
          return from(this.storeAuthData({
            token: response.access_token,
            user
          })).pipe(map(() => {
            this.currentUserSubject.next(user);
            return response;
          }));
        }),
        catchError(async error => {
          const toast = await this.toastCtrl.create({
            message: error.error?.message || 'Error al iniciar sesión',
            duration: 3000,
            position: 'bottom',
            color: 'danger'
          });
          toast.present();
          
          throw error;
        })
      );
  }

  // Para usuarios de prueba
  async loginMockUser(userData: User): Promise<void> {
    if (environment.production) {
      throw new Error('El acceso de prueba no está disponible en producción');
    }
    const mockResponse = {
      token: 'fake-token-for-development',
      user: userData
    };
    
    await this.storeAuthData(mockResponse);
    this.currentUserSubject.next(userData);
    
    const toast = await this.toastCtrl.create({
      message: 'Inicio de sesión exitoso',
      duration: 2000,
      position: 'bottom',
      color: 'success'
    });
    toast.present();
  }

  private async storeAuthData(response: { token: string, user: User }): Promise<void> {
    await this.whenReady();
    await this.storage.set('token', response.token);
    await this.storage.set('user', response.user);
  }

  async logout(): Promise<void> {
    await this.whenReady();
    
    await this.storage.remove('token');
    await this.storage.remove('user');
    this.currentUserSubject.next(null);
    
    // Mostrar mensaje de sesión cerrada
    const toast = await this.toastCtrl.create({
      message: 'Sesión cerrada correctamente',
      duration: 2000,
      position: 'bottom',
      color: 'success'
    });
    toast.present();
    
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isAuthenticated(): boolean {
    return !!this.currentUserSubject.value;
  }

  getUserRole(): string | null {
    return this.currentUserSubject.value?.rol || null;
  }

  hasRole(role: string): boolean {
    return this.getUserRole() === role;
  }
}
