export interface Comida {
    id: string;
    nombre: string;
    descripcion: string;
    precio: number;
    tipo: 'Bandeja' | 'Sopa';
    disponible: boolean;
  } 