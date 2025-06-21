import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Producto {
  id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  categoria: string;
  disponible: boolean;
  imagenUrl: string;
  tiempoPreparacion?: number; // en minutos
  ingredientes?: string[];
  alergenos?: string[];
}

@Injectable({
  providedIn: 'root'
})
export class ProductoService {
  private apiUrl = `${environment.apiUrl}/productos`;
  
  constructor(private http: HttpClient) { }

  // Obtener todos los productos
  getProductos(): Observable<Producto[]> {
    // Para pruebas, devolver el mock. En una app real, sería una llamada http.
    return of(this.mockProductos);
  }

  // Obtener productos disponibles
  getProductosDisponibles(): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${this.apiUrl}/disponibles`);
  }

  // Obtener producto por ID
  getProductoById(id: string): Observable<Producto | undefined> {
    const producto = this.mockProductos.find(p => p.id === id);
    return of(producto);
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

  // Para pruebas: Obtener productos simulados
  getProductosMock(): Producto[] {
    return [
      {
        id: 'prod-1',
        nombre: 'Hamburguesa Clásica',
        descripcion: 'Hamburguesa con carne de res, queso, lechuga, tomate y cebolla',
        precio: 15000,
        categoria: 'Platos Principales',
        disponible: true,
        tiempoPreparacion: 15,
        ingredientes: ['Carne de res', 'Pan', 'Queso', 'Lechuga', 'Tomate', 'Cebolla'],
        imagenUrl: 'assets/icon/favicon.png'
      },
      {
        id: 'prod-2',
        nombre: 'Pizza Margarita',
        descripcion: 'Pizza con salsa de tomate, queso mozzarella y albahaca',
        precio: 22000,
        categoria: 'Platos Principales',
        disponible: true,
        tiempoPreparacion: 20,
        ingredientes: ['Masa', 'Salsa de tomate', 'Queso mozzarella', 'Albahaca'],
        imagenUrl: 'assets/icon/favicon.png'
      },
      {
        id: 'prod-3',
        nombre: 'Pasta Carbonara',
        descripcion: 'Pasta con salsa cremosa, panceta y queso parmesano',
        precio: 28000,
        categoria: 'Platos Principales',
        disponible: true,
        tiempoPreparacion: 18,
        ingredientes: ['Pasta', 'Huevo', 'Panceta', 'Queso parmesano', 'Pimienta negra'],
        imagenUrl: 'assets/icon/favicon.png'
      },
      {
        id: 'prod-4',
        nombre: 'Ensalada César',
        descripcion: 'Lechuga romana, crutones, pollo, queso parmesano y salsa césar',
        precio: 18000,
        categoria: 'Ensaladas',
        disponible: true,
        tiempoPreparacion: 10,
        ingredientes: ['Lechuga romana', 'Pollo', 'Crutones', 'Queso parmesano', 'Salsa césar'],
        imagenUrl: 'assets/icon/favicon.png'
      },
      {
        id: 'prod-5',
        nombre: 'Limonada Natural',
        descripcion: 'Limonada fresca preparada con limones naturales',
        precio: 5000,
        categoria: 'Bebidas',
        disponible: true,
        tiempoPreparacion: 5,
        ingredientes: ['Limón', 'Agua', 'Azúcar'],
        imagenUrl: 'assets/icon/favicon.png'
      }
    ];
  }

  // Obtener categorías simuladas
  getCategoriasMock(): string[] {
    return ['Entradas', 'Platos principales', 'Postres', 'Bebidas', 'Acompañamientos'];
  }

  // Mock data for products
  private mockProductos: Producto[] = [
    {
      id: 'f44d7be4-4f6a-41dc-a13e-e825c0b1c740',
      nombre: 'Refresco Hit Frutas Tropicales X 500 Ml',
      descripcion: 'Deléitate con todo el sabor de la fruta en toda su expresión con Hit Frutas Tropicales.',
      precio: 3000,
      categoria: 'Bebidas',
      disponible: true,
      imagenUrl: 'assets/icon/favicon.png',
      tiempoPreparacion: 0,
      ingredientes: []
    },
    {
      id: '0ecbd80f-b6f5-43f7-b072-d99c2f6fc52d',
      nombre: 'PONY MALTA botella (330 ml)',
      descripcion: 'Sin alcohol. Pasteurizada. Consumir en el menor tiempo posible',
      precio: 2800,
      categoria: 'Bebidas',
      disponible: true,
      imagenUrl: 'assets/icon/favicon.png',
      tiempoPreparacion: 0,
      ingredientes: []
    },
    {
      id: '1ca395af-6af8-4ed0-a9c8-f6c752c343b2',
      nombre: 'Cafe',
      descripcion: 'Bebida Caliente ',
      precio: 2000,
      categoria: 'Bebidas',
      disponible: true,
      imagenUrl: 'assets/icon/favicon.png',
      tiempoPreparacion: 0,
      ingredientes: []
    },
    {
      id: '65c2c679-adc6-4ba7-bce6-fd1b17fb56d5',
      nombre: 'Gaseosa Manzana Postobon X 400 Ml',
      descripcion: 'Manzana Postobón es única por su sabor y color, bebida perfecta para disfrutar de buenos momentos.',
      precio: 2800,
      categoria: 'Bebidas',
      disponible: true,
      imagenUrl: 'assets/icon/favicon.png',
      tiempoPreparacion: 0,
      ingredientes: []
    }
  ];
} 