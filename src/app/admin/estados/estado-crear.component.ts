import { AdminSessionComponent } from '../admin-session.component';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, ToastController } from '@ionic/angular';
import { Router } from '@angular/router';
import { EstadoService } from '../../services/estado.service';
import { addIcons } from 'ionicons';
import { addOutline } from 'ionicons/icons';

@Component({
  selector: 'app-estado-crear',
  templateUrl: './estado-crear.component.html',
  styleUrls: ['./estado-crear.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, FormsModule, IonicModule]
})
export class EstadoCrearComponent {
  nuevoEstado = {
    nombre: '',
    descripcion: ''
  };
  loading = false;
  submitted = false;

  constructor(
    private estadoService: EstadoService,
    private router: Router,
    private toastController: ToastController
  ) {
    addIcons({ addOutline });
  }

  async crearEstado() {
    this.submitted = true;
    
    if (!this.nuevoEstado.nombre.trim()) {
      return;
    }

    this.loading = true;

    try {
      const estadoData = {
        nombre: this.nuevoEstado.nombre.trim(),
        descripcion: this.nuevoEstado.descripcion.trim() || undefined
      };

      await this.estadoService.createEstado(estadoData).toPromise();
      
      const toast = await this.toastController.create({
        message: 'Estado creado exitosamente',
        duration: 2000,
        color: 'success'
      });
      await toast.present();

      this.router.navigate(['/admin/estados']);
    } catch (error) {
      console.error('Error al crear estado:', error);
      const toast = await this.toastController.create({
        message: 'Error al crear el estado',
        duration: 3000,
        color: 'danger'
      });
      await toast.present();
    } finally {
      this.loading = false;
    }
  }
} 