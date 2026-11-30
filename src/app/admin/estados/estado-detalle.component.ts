import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, ToastController, AlertController } from '@ionic/angular';
import { ActivatedRoute, Router } from '@angular/router';
import { EstadoService } from '../../services/estado.service';
import { Estado } from '../../interfaces/estado.interface';
import { addIcons } from 'ionicons';
import { 
  refresh, 
  saveOutline, 
  trashOutline, 
  alertCircleOutline, 
  arrowBackOutline 
} from 'ionicons/icons';

@Component({
  selector: 'app-estado-detalle',
  templateUrl: './estado-detalle.component.html',
  styleUrls: ['./estado-detalle.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, FormsModule, IonicModule]
})
export class EstadoDetalleComponent implements OnInit {
  estado: Estado | null = null;
  loading = false;
  submitted = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private estadoService: EstadoService,
    private toastController: ToastController,
    private alertController: AlertController
  ) {
    addIcons({ 
      refresh, 
      saveOutline, 
      trashOutline, 
      alertCircleOutline, 
      arrowBackOutline 
    });
  }

  ngOnInit() {
    this.cargarEstado();
  }

  cargarEstado() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loading = true;
      this.estadoService.getEstadoById(id).subscribe({
        next: (estado) => {
          this.estado = estado;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error al cargar estado:', error);
          this.loading = false;
          this.presentToast('Error al cargar el estado', 'danger');
        }
      });
    }
  }

  async actualizarEstado() {
    this.submitted = true;
    
    if (!this.estado || !this.estado.nombre.trim()) {
      return;
    }

    this.loading = true;

    try {
      const estadoData = {
        nombre: this.estado.nombre.trim(),
        descripcion: this.estado.descripcion?.trim() || undefined
      };

      const estadoActualizado = await this.estadoService.updateEstado(this.estado.id, estadoData).toPromise();
      if (estadoActualizado) {
        this.estado = estadoActualizado;
      }
      
      const toast = await this.toastController.create({
        message: 'Estado actualizado exitosamente',
        duration: 2000,
        color: 'success'
      });
      await toast.present();
    } catch (error) {
      console.error('Error al actualizar estado:', error);
      const toast = await this.toastController.create({
        message: 'Error al actualizar el estado',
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
      message: `¿Estás seguro de que deseas eliminar el estado "${this.estado?.nombre}"?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.eliminarEstado();
          }
        }
      ]
    });

    await alert.present();
  }

  async eliminarEstado() {
    if (!this.estado) return;

    this.loading = true;

    try {
      await this.estadoService.deleteEstado(this.estado.id).toPromise();
      
      const toast = await this.toastController.create({
        message: 'Estado eliminado exitosamente',
        duration: 2000,
        color: 'success'
      });
      await toast.present();

      this.router.navigate(['/admin/estados']);
    } catch (error) {
      console.error('Error al eliminar estado:', error);
      const toast = await this.toastController.create({
        message: 'Error al eliminar el estado',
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