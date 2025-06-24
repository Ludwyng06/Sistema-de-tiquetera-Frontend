import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { Producto } from '../interfaces/producto.interface';

@Injectable({
  providedIn: 'root'
})
export class ProductoService {
  private apiUrl = `${environment.apiUrl}/productos`;
  
  constructor(private http: HttpClient) { }

  // Obtener todos los productos
  getProductos(): Observable<Producto[]> {
    return this.http.get<Producto[]>(this.apiUrl);
  }

  // Obtener productos disponibles
  getProductosDisponibles(): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${this.apiUrl}/disponibles`);
  }

  // Obtener producto por ID
  getProductoById(id: string): Observable<Producto | undefined> {
    // Usar HTTP real en lugar de mock
    return this.http.get<Producto>(`${this.apiUrl}/${id}`);
  }

  // Obtener productos por categoría
  getProductosByCategoria(categoria: string): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${this.apiUrl}/categoria/${categoria}`);
  }

  // Crear producto
  createProducto(productoData: Omit<Producto, 'id'>): Observable<Producto> {
    return this.http.post<Producto>(this.apiUrl, productoData);
  }

  // Actualizar producto
  updateProducto(id: string, productoData: Partial<Producto>): Observable<Producto> {
    return this.http.patch<Producto>(`${this.apiUrl}/${id}`, productoData);
  }

  // Eliminar producto
  deleteProducto(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // Cambiar disponibilidad del producto
  cambiarDisponibilidad(id: string, disponible: boolean): Observable<Producto> {
    return this.http.patch<Producto>(`${this.apiUrl}/${id}/disponibilidad`, { disponible });
  }

  // Obtener categorías disponibles
  getCategorias(): Observable<string[]> {
    // En una app real, esto podría venir de un endpoint
    return this.http.get<string[]>(`${this.apiUrl}/categorias`);
  }


} 