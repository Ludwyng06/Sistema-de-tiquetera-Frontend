import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController, AlertController } from '@ionic/angular';
import { ActivatedRoute, Router } from '@angular/router';
import { UsuarioService } from '../../services/usuario.service';
import { Usuario } from '../../interfaces/usuario.interface';
import { FormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { arrowBack, refresh, create } from 'ionicons/icons';

@Component({
  selector: 'app-cliente-detalle',
  templateUrl: './cliente-detalle.component.html',
  styleUrls: ['./cliente-detalle.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, IonicModule, FormsModule]
})
export class ClienteDetalleComponent implements OnInit {
  cliente: Usuario | null = null;
  loading = true;
  error: string | null = null;
  editMode = false;
  formCliente: Partial<Usuario> = {};
  clienteId: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private usuarioService: UsuarioService,
    private toastController: ToastController,
    private alertController: AlertController
  ) {
    addIcons({ arrowBack, refresh, create });
  }

  ngOnInit() {
    this.clienteId = this.route.snapshot.paramMap.get('id') || '';
    if (this.clienteId) {
      this.cargarCliente(this.clienteId);
    } else {
      this.error = 'ID de cliente no válido';
      this.loading = false;
    }
  }

  cargarCliente(id: string) {
    this.loading = true;
    this.error = null;
    this.usuarioService.getUsuarioById(id).subscribe({
      next: (cliente) => {
        this.cliente = cliente;
        this.formCliente = { ...cliente };
        this.loading = false;
      },
      error: (err) => {
        this.error = 'No se pudo cargar el cliente';
        this.loading = false;
      }
    });
  }

  activarEdicion() {
    this.editMode = true;
    this.formCliente = { ...this.cliente };
  }

  cancelarEdicion() {
    this.editMode = false;
    this.formCliente = { ...this.cliente };
  }

  guardarCambios() {
    if (!this.cliente) return;
    this.loading = true;
    this.usuarioService.updateUsuario(this.cliente.id, {
      nombre: this.formCliente.nombre,
      usuario: this.formCliente.usuario,
      cedula: this.formCliente.cedula,
      pin: this.formCliente.pin
    }).subscribe({
      next: (updated) => {
        this.cliente = updated;
        this.editMode = false;
        this.loading = false;
        this.presentToast('Cliente actualizado correctamente', 'success');
      },
      error: () => {
        this.presentToast('Error al actualizar el cliente', 'danger');
        this.loading = false;
      }
    });
  }

  async confirmarEliminacion() {
    const alert = await this.alertController.create({
      header: 'Confirmar eliminación',
      message: `¿Está seguro de que desea eliminar el cliente "${this.cliente?.nombre}"?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive', handler: () => this.eliminarCliente() }
      ]
    });
    await alert.present();
  }

  eliminarCliente() {
    if (!this.cliente) return;
    this.loading = true;
    this.usuarioService.deleteUsuario(this.cliente.id).subscribe({
      next: () => {
        this.presentToast('Cliente eliminado correctamente', 'success');
        this.router.navigate(['/admin/clientes']);
      },
      error: () => {
        this.presentToast('Error al eliminar el cliente', 'danger');
        this.loading = false;
      }
    });
  }

  getColorEstado(): string {
    if (!this.cliente) return 'medium';
    return this.cliente.activo ? 'success' : 'danger';
  }

  getEstadoTexto(): string {
    if (!this.cliente) return 'Desconocido';
    return this.cliente.activo ? 'Activo' : 'Inactivo';
  }

  editarCliente() {
    this.router.navigate(['/admin/clientes/editar', this.clienteId]);
  }

  verTiqueteras() {
    // Navegar a las tiqueteras del cliente
    this.router.navigate(['/admin/tiqueteras'], { 
      queryParams: { cliente: this.clienteId } 
    });
  }

  crearTiquetera() {
    // Navegar a crear tiquetera para este cliente
    this.router.navigate(['/admin/tiqueteras/crear'], { 
      queryParams: { cliente: this.clienteId } 
    });
  }

  volver() {
    this.router.navigate(['/admin/clientes']);
  }

  recargar() {
    this.cargarCliente(this.clienteId);
  }

  async presentToast(message: string, color: 'success' | 'danger') {
    const toast = await this.toastController.create({
      message,
      duration: 2500,
      color
    });
    await toast.present();
  }
} 