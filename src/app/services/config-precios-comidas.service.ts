import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';

export interface ConfigPreciosComidas {
  id: number;
  precio_completo: number;
  porcentaje_bandeja: number;
  porcentaje_sopa: number;
  actualizado_en: string;
}

@Injectable({
  providedIn: 'root'
})
export class ConfigPreciosComidasService {
  private apiUrl = `${environment.apiUrl}/config-precios-comidas`;

  constructor(private http: HttpClient) {}

  getConfig(): Observable<ConfigPreciosComidas> {
    return this.http.get<ConfigPreciosComidas>(this.apiUrl);
  }

  updateConfig(config: Partial<ConfigPreciosComidas>): Observable<ConfigPreciosComidas> {
    return this.http.put<ConfigPreciosComidas>(this.apiUrl, config);
  }
} 