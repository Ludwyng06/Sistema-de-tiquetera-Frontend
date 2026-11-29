import { Comida } from './comida.interface';
import { Tiquetera } from '../services/tiquetera.service';

// Interfaces para la estructura anidada de Orden
export interface Mesa {
    id: string;
    nombre: string;
    numero: number;
    zona: string;
}

export interface Mesero {
    id:string;
    nombre: string;
}

export interface Estado {
    id: string;
    nombre: string;
}

export interface ProductoAdicional {
    id: number;
    cantidad: number;
    producto: any; // O una interfaz Producto más específica si se tiene
}

export interface ClienteOrden {
    id: number;
    cliente_id?: string;
    nombre_cliente_efectivo?: string;
    tipoComida: any; // O una interfaz TipoComida
    comidaBandeja?: Comida;
    comidaSopa?: Comida;
    productosAdicionales: ProductoAdicional[];
    // Propiedades adicionales para el mesero
    tiquetera?: Tiquetera | null; // Tiquetera activa del cliente
    nombreReal?: string; // Nombre real del cliente
}

// Interfaz que usa el modal de selección de comida para enviar datos
export interface PedidoProducto {
  id: string;
  nombre: string;
  cantidad: number;
  precio: number;
}

// Interfaz principal de Orden
export interface Orden {
  estadoSaga?: string;
  pagoId?: string | null;
  id: string;
  mesa: Mesa;
  mesero: Mesero;
  estado: Estado;
  total: number;
  created_at: Date;
  updated_at: Date;
  clientes: ClienteOrden[];

  // Campos nuevos/refactorizados (opcionales para compatibilidad)
  mesaId?: string;
  nombreMesa?: string;
  clienteId?: string;
  nombreCliente?: string;
  items?: any[];
  fecha?: string;
  comidas?: Comida[];
  productos?: PedidoProducto[];
  // Propiedades para distinguir método de pago
  metodo_pago?: string;
  metodoPago?: string;
}

// --- DTOs para creación y actualización ---

export interface ProductoAdicionalDto {
  producto_id: string;
  cantidad?: number;
}

export interface ClienteOrdenDto {
  cliente_id?: string;
  nombre_cliente_efectivo?: string;
  tipo_comida_id: number;
  comida_bandeja_id?: number;
  comida_sopa_id?: number;
  productosAdicionales: ProductoAdicionalDto[];
}

export interface CreateOrdenDto {
  mesaid: string;
  meseroid: string;
  estadoid: string;
  clientes: ClienteOrdenDto[];
}

export interface UpdateOrdenEstadoDto {
  estado: string;
}
