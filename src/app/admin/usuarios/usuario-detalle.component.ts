import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { UsuarioService } from '../../services/usuario.service';
import { Usuario, UpdateUsuarioDto } from '../../interfaces/usuario.interface';
import { ToastController, AlertController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { save, trash } from 'ionicons/icons';

@Component({
  selector: 'app-usuario-detalle',
  templateUrl: './usuario-detalle.component.html',
  styleUrls: ['./usuario-detalle.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, FormsModule, IonicModule]
})
export class UsuarioDetalleComponent implements OnInit {
  usuario: Usuario | null = null;
  nuevaPassword: string = '';
  loading = false;
  submitted = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private usuarioService: UsuarioService,
    private toastController: ToastController,
    private alertController: AlertController
  ) {
    addIcons({ save, trash });
  }

  ngOnInit() {
    this.cargarUsuario();
  }

  cargarUsuario() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loading = true;
      this.usuarioService.getUsuarioById(id).subscribe({
        next: (usuario) => {
          this.usuario = usuario;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error al cargar usuario:', error);
          this.loading = false;
          this.presentToast('Error al cargar el usuario', 'danger');
        }
      });
    }
  }

  async actualizarUsuario() {
    this.submitted = true;
    
    if (!this.usuario || !this.usuario.nombre.trim() || !this.usuario.usuario.trim()) {
      return;
    }

    this.loading = true;

    try {
      const usuarioData: UpdateUsuarioDto = {
        nombre: this.usuario.nombre.trim(),
        usuario: this.usuario.usuario.trim(),
        role: this.usuario.rol as 'cajero' | 'mesero'
      };

      // Solo incluir password si se proporcionó una nueva
      if (this.nuevaPassword.trim()) {
        usuarioData.password = this.nuevaPassword.trim();
      }

      const usuarioActualizado = await this.usuarioService.updateUsuario(this.usuario.id, usuarioData).toPromise();
      if (usuarioActualizado) {
        this.usuario = usuarioActualizado;
        this.nuevaPassword = ''; // Limpiar el campo de contraseña
      }
      
      const toast = await this.toastController.create({
        message: 'Usuario actualizado exitosamente',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
    } catch (error) {
      console.error('Error al actualizar usuario:', error);
      let errorMessage = 'Error al actualizar el usuario';
      
      if (error && typeof error === 'object' && 'error' in error) {
        const errorObj = error as any;
        if (errorObj.error?.message) {
          errorMessage = errorObj.error.message;
        }
      }
      
      const toast = await this.toastController.create({
        message: errorMessage,
        duration: 3000,
        color: 'danger'
      });
      await toast.present();
    } finally {
      this.loading = false;
    }
  }

  async confirmarEliminacion() {
    const alert = await this.alertController.create({
      header: 'Confirmar eliminación',
      message: `¿Estás seguro de que deseas eliminar el usuario "${this.usuario?.nombre}"?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.eliminarUsuario();
          }
        }
      ]
    });

    await alert.present();
  }

  async eliminarUsuario() {
    if (!this.usuario) return;

    this.loading = true;

    try {
      await this.usuarioService.deleteUsuario(this.usuario.id).toPromise();
      
      const toast = await this.toastController.create({
        message: 'Usuario eliminado exitosamente',
        duration: 2000,
        color: 'success'
      });
      await toast.present();

      this.router.navigate(['/admin/usuarios']);
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
      const toast = await this.toastController.create({
        message: 'Error al eliminar el usuario',
        duration: 3000,
        color: 'danger'
      });
      await toast.present();
    } finally {
      this.loading = false;
    }
  }

  async presentToast(message: string, color: 'success' | 'danger') {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      color: color
    });
    await toast.present();
  }
} 