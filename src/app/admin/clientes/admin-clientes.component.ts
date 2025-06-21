import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, AlertController, ToastController } from '@ionic/angular';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../services/users.service';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs/operators';
import { addIcons } from 'ionicons';
import { personCircle, eye, create, trash, add, play, pause, arrowBack, refresh } from 'ionicons/icons';

// Definimos la interfaz del Cliente basada en la entidad User del backend
export interface Cliente {
  id: string;
  nombre: string;
  cedula: string;
  usuario: string;
  pin: string;
  activo: boolean;
  createdAt: Date;
  updatedAt: Date;
  rol: string;
  totalTiqueteras?: number;
  tiqueterasActivas?: number;
}

@Component({
  selector: 'app-admin-clientes',
  templateUrl: './admin-clientes.component.html',
  styleUrls: ['./admin-clientes.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule]
})
export class AdminClientesComponent implements OnInit {
  clientes: Cliente[] = [];
  clientesFiltrados: Cliente[] = [];
  loading = true;
  error: string | null = null;
  searchTerm: string = '';

  constructor(
    private router: Router,
    private alertController: AlertController,
    private toastController: ToastController,
    private userService: UserService
  ) {
    addIcons({ personCircle, eye, create, trash, add, play, pause, arrowBack, refresh });
  }

  ngOnInit() {
    this.loadClientes();
  }

  loadClientes() {
    this.loading = true;
    this.error = null;
    
    // Cargar clientes reales del backend
    this.userService.getByRole('cliente')
      .pipe(finalize(() => this.loading = false))
      .subscribe({
        next: (usuarios) => {
          // Convertir usuarios a interface Cliente y agregar datos de tiqueteras
          this.clientes = usuarios.map(user => ({
            id: user.id,
            nombre: user.nombre,
            cedula: user.cedula || '',
            usuario: user.usuario || '',
            pin: user.pin || '',
            activo: user.activo ?? false,
            createdAt: user.createdAt || new Date(),
            updatedAt: user.updatedAt || new Date(),
            rol: user.rol,
            totalTiqueteras: 0, // TODO: Obtener de API de tiqueteras
            tiqueterasActivas: 0 // TODO: Obtener de API de tiqueteras
          }));
          this.clientesFiltrados = [...this.clientes];
          console.log('Clientes cargados desde el backend:', this.clientes);
        },
        error: (error) => {
          console.error('Error al cargar clientes:', error);
          this.error = 'Error al cargar clientes del servidor';
          // Fallback a datos mock solo en caso de error
          this.clientes = this.getClientesMock();
          this.clientesFiltrados = [...this.clientes];
        }
      });
  }

  // Función de búsqueda por nombre completo o cédula
  onSearchChange() {
    if (!this.searchTerm.trim()) {
      this.clientesFiltrados = [...this.clientes];
      return;
    }

    // Si hay término de búsqueda, usar API del backend para búsqueda optimizada
    this.userService.searchClientes(this.searchTerm.trim())
      .subscribe({
        next: (usuarios) => {
          this.clientesFiltrados = usuarios.map(user => ({
            id: user.id,
            nombre: user.nombre,
            cedula: user.cedula || '',
            usuario: user.usuario || '',
            pin: user.pin || '',
            activo: user.activo ?? false,
            createdAt: user.createdAt || new Date(),
            updatedAt: user.updatedAt || new Date(),
            rol: user.rol,
            totalTiqueteras: 0, // TODO: Obtener de API de tiqueteras
            tiqueterasActivas: 0 // TODO: Obtener de API de tiqueteras
          }));
        },
        error: (error) => {
          console.error('Error en búsqueda:', error);
          // Fallback a búsqueda local
          const searchLower = this.searchTerm.toLowerCase().trim();
          this.clientesFiltrados = this.clientes.filter(cliente => 
            cliente.nombre.toLowerCase().includes(searchLower) ||
            (cliente.cedula && cliente.cedula.toLowerCase().includes(searchLower))
          );
        }
      });
  }

  // Limpiar búsqueda
  clearSearch() {
    this.searchTerm = '';
    this.clientesFiltrados = [...this.clientes];
  }

  // Métodos para las estadísticas
  getTotalClientes(): number {
    return this.clientesFiltrados.length;
  }

  getClientesActivos(): number {
    return this.clientesFiltrados.filter(c => c.activo).length;
  }

  getClientesConTiqueteras(): number {
    return this.clientesFiltrados.filter(c => (c.totalTiqueteras || 0) > 0).length;
  }

  getTotalTiqueteras(): number {
    return this.clientesFiltrados.reduce((sum, c) => sum + (c.totalTiqueteras || 0), 0);
  }

  // Navegación
  verDetalle(id: string) {
    this.router.navigate(['/admin/clientes/detalle', id]);
  }

  editarCliente(id: string) {
    this.router.navigate(['/admin/clientes/editar', id]);
  }

  crearCliente() {
    this.router.navigate(['/admin/clientes/crear']);
  }

  async eliminarCliente(cliente: Cliente) {
    const alert = await this.alertController.create({
      header: 'Confirmar eliminación',
      message: `¿Está seguro de que desea eliminar el cliente "${cliente.nombre}"?`,
      subHeader: cliente.totalTiqueteras && cliente.totalTiqueteras > 0 
        ? `Este cliente tiene ${cliente.totalTiqueteras} tiquetera(s) asociada(s)`
        : undefined,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.confirmarEliminacion(cliente.id);
          }
        }
      ]
    });

    await alert.present();
  }

  async confirmarEliminacion(clienteId: string) {
    // Aquí iría la llamada a la API para eliminar
    // this.clienteService.deleteCliente(clienteId).subscribe(...)
    
    // Simulación
    this.clientes = this.clientes.filter(c => c.id !== clienteId);
    this.onSearchChange(); // Actualizar filtros
    
    const toast = await this.toastController.create({
      message: 'Cliente eliminado exitosamente',
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }

  async toggleEstadoCliente(cliente: Cliente) {
    const nuevoEstado = !cliente.activo;
    const accion = nuevoEstado ? 'activar' : 'desactivar';
    
    const alert = await this.alertController.create({
      header: `Confirmar cambio de estado`,
      message: `¿Está seguro de que desea ${accion} el cliente "${cliente.nombre}"?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: nuevoEstado ? 'Activar' : 'Desactivar',
          handler: () => {
            this.cambiarEstadoCliente(cliente, nuevoEstado);
          }
        }
      ]
    });

    await alert.present();
  }

  async cambiarEstadoCliente(cliente: Cliente, nuevoEstado: boolean) {
    // Aquí iría la llamada a la API
    // this.clienteService.updateCliente(cliente.id, { activo: nuevoEstado }).subscribe(...)
    
    // Simulación
    cliente.activo = nuevoEstado;
    cliente.updatedAt = new Date();
    
    const toast = await this.toastController.create({
      message: `Cliente ${nuevoEstado ? 'activado' : 'desactivado'} exitosamente`,
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }

  volver() {
    this.router.navigate(['/admin']);
  }

  recargar() {
    this.loadClientes();
  }

  // Datos mock para desarrollo (solo como fallback)
  getClientesMock(): Cliente[] {
    return [
      {
        id: '1',
        nombre: 'Juan Carlos Pérez',
        cedula: '12345678',
        usuario: 'juan.perez',
        pin: '1234',
        activo: true,
        createdAt: new Date('2024-01-15'),
        updatedAt: new Date('2024-01-15'),
        rol: 'cliente',
        totalTiqueteras: 3,
        tiqueterasActivas: 2
      },
      {
        id: '2',
        nombre: 'María Fernanda López',
        cedula: '87654321',
        usuario: 'maria.lopez',
        pin: '5678',
        activo: true,
        createdAt: new Date('2024-02-10'),
        updatedAt: new Date('2024-02-20'),
        rol: 'cliente',
        totalTiqueteras: 1,
        tiqueterasActivas: 1
      },
      {
        id: '3',
        nombre: 'Carlos Eduardo Martínez',
        cedula: '11223344',
        usuario: 'carlos.martinez',
        pin: '9012',
        activo: false,
        createdAt: new Date('2024-01-08'),
        updatedAt: new Date('2024-03-01'),
        rol: 'cliente',
        totalTiqueteras: 0,
        tiqueterasActivas: 0
      }
    ];
  }
} 