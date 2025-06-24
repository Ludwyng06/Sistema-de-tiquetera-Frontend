import { Categoria } from './categoria.interface';

export interface Producto {
    id: string;
    nombre: string;
    descripcion: string;
    precio: number;
    disponible: boolean;
    categoria?: string | Categoria; // Para compatibilidad con mock o relación completa
    categoriaid?: string; // Campo real de la BD (para compatibilidad)
    imagenUrl?: string; // Hacerlo opcional para evitar errores
    tiempoPreparacion?: number; // en minutos
    ingredientes?: string[];
    alergenos?: string[];
    createdAt?: Date;
    updatedAt?: Date;
  } 