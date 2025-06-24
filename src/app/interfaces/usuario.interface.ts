export interface Usuario {
  id: string;
  nombre: string;
  usuario: string;
  cedula?: string;
  pin?: string;
  contrasena?: string;
  rol: 'admin' | 'cajero' | 'mesero' | 'cliente';
  activo?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CreateUsuarioDto {
  nombre: string;
  usuario: string;
  contrasena: string;
  rol: 'cajero' | 'mesero';
  cedula?: string;
  pin?: string;
}

export interface UpdateUsuarioDto {
  nombre?: string;
  usuario?: string;
  password?: string;
  role?: 'cajero' | 'mesero';
  isActive?: boolean;
  cedula?: string;
  pin?: string;
} 