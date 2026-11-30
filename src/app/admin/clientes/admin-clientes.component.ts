import { AdminSessionComponent } from '../admin-session.component';
import { apiErrorMessage } from '../../services/api-feedback';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, AlertController, ToastController } from '@ionic/angular';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../services/users.service';
import { finalize } from 'rxjs/operators';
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
  imports: [AdminSessionComponent, CommonModule, IonicModule, FormsModule]
})
export class AdminClientesComponent implements OnInit {
  clientes: Cliente[] = [];
  clientesFiltrados: Cliente[] = [];
  loading = true;
  error: string | null = null;
  actionError: string | null = null;
  savingClienteId: string | null = null;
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
    if (this.savingClienteId) return;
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
          const search = this.searchTerm.toLowerCase().trim();
          this.clientesFiltrados = this.clientes.filter(cliente => !search || cliente.nombre.toLowerCase().includes(search) || cliente.cedula.toLowerCase().includes(search));
          console.log('Clientes cargados desde el backend:', this.clientes);
        },
        error: (error) => {
          console.error('Error al cargar clientes:', error);
          this.error = apiErrorMessage(error, 'Error al cargar clientes del servidor');
          this.clientes = [];
          this.clientesFiltrados = [];
        }
      });
  }

  // Función de búsqueda por nombre completo o cédula
  onSearchChange() {
    this.error = null;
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
          this.error = apiErrorMessage(error, 'Error al buscar clientes');
          this.clientesFiltrados = [];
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
    if (this.savingClienteId || this.loading) return;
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

  confirmarEliminacion(clienteId: string) {
    if (this.savingClienteId || this.loading) return;
    this.savingClienteId = clienteId;
    this.actionError = null;
    this.userService.delete(clienteId).pipe(finalize(() => this.savingClienteId = null)).subscribe({
      next: async () => {
        this.clientes = this.clientes.filter(cliente => cliente.id !== clienteId);
        this.clientesFiltrados = this.clientesFiltrados.filter(cliente => cliente.id !== clienteId);
        const toast = await this.toastController.create({
          message: 'Cliente eliminado exitosamente', duration: 2000, color: 'success'
        });
        await toast.present();
      },
      error: error => { this.actionError = apiErrorMessage(error, 'No se pudo eliminar el cliente'); }
    });
  }

  async toggleEstadoCliente(cliente: Cliente) {
    if (this.savingClienteId || this.loading) return;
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

  cambiarEstadoCliente(cliente: Cliente, nuevoEstado: boolean) {
    if (this.savingClienteId || this.loading) return;
    this.savingClienteId = cliente.id;
    this.actionError = null;
    this.userService.update(cliente.id, { activo: nuevoEstado }).pipe(finalize(() => this.savingClienteId = null)).subscribe({
      next: async actualizado => {
        // Solo reflejar el estado que confirma el gateway.
        for (const entry of [...this.clientes, ...this.clientesFiltrados]) {
          if (entry.id === cliente.id) {
            entry.activo = actualizado.activo ?? nuevoEstado;
            if (actualizado.updatedAt) entry.updatedAt = actualizado.updatedAt;
          }
        }
        const toast = await this.toastController.create({
          message: `Cliente ${actualizado.activo ?? nuevoEstado ? 'activado' : 'desactivado'} exitosamente`,
          duration: 2000, color: 'success'
        });
        await toast.present();
      },
      error: error => { this.actionError = apiErrorMessage(error, 'No se pudo actualizar el estado del cliente'); }
    });
  }

  volver() {
    this.router.navigate(['/admin']);
  }

  recargar() {
    this.loadClientes();
  }

}
