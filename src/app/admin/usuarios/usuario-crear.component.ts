import { AdminSessionComponent } from '../admin-session.component';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { UsuarioService } from '../../services/usuario.service';
import { CreateUsuarioDto } from '../../interfaces/usuario.interface';
import { ToastController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { personAdd } from 'ionicons/icons';

@Component({
  selector: 'app-usuario-crear',
  templateUrl: './usuario-crear.component.html',
  styleUrls: ['./usuario-crear.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, FormsModule, IonicModule]
})
export class UsuarioCrearComponent {
  nuevoUsuario: CreateUsuarioDto = {
    nombre: '',
    usuario: '',
    contrasena: '',
    rol: 'mesero'
  };
  loading = false;
  submitted = false;

  constructor(
    private usuarioService: UsuarioService,
    private router: Router,
    private toastController: ToastController
  ) {
    addIcons({ personAdd });
  }

  isFormValid(): boolean {
    return this.nuevoUsuario.nombre.trim() !== '' &&
           this.nuevoUsuario.usuario.trim() !== '' &&
           this.nuevoUsuario.contrasena.trim() !== '' &&
           this.nuevoUsuario.rol !== null;
  }

  async crearUsuario() {
    this.submitted = true;
    
    if (!this.isFormValid()) {
      return;
    }

    this.loading = true;

    try {
      const usuarioData: CreateUsuarioDto = {
        nombre: this.nuevoUsuario.nombre.trim(),
        usuario: this.nuevoUsuario.usuario.trim(),
        contrasena: this.nuevoUsuario.contrasena.trim(),
        rol: this.nuevoUsuario.rol
      };

      await this.usuarioService.createUsuario(usuarioData).toPromise();
      
      const toast = await this.toastController.create({
        message: 'Usuario creado exitosamente',
        duration: 2000,
        color: 'success'
      });
      await toast.present();

      this.router.navigate(['/admin/usuarios']);
    } catch (error) {
      console.error('Error al crear usuario:', error);
      let errorMessage = 'Error al crear el usuario';
      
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
} 