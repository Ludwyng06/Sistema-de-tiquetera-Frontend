import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController, AlertController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { ComidasService } from 'src/app/services/comidas.service';

@Component({
  selector: 'app-tipo-comida-detalle',
  templateUrl: './tipo-comida-detalle.component.html',
  styleUrls: ['./tipo-comida-detalle.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, IonicModule, FormsModule]
})
export class TipoComidaDetalleComponent implements OnInit {
  id!: number;
  nombre = '';
  descripcion = '';
  loading = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private comidasService: ComidasService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController
  ) {}

  ngOnInit() {
    this.id = +this.route.snapshot.paramMap.get('id')!;
    this.cargarTipoComida();
  }

  cargarTipoComida() {
    this.loading = true;
    this.comidasService.getTipoComida(this.id).subscribe({
      next: (tipo) => {
        this.nombre = tipo.nombre;
        this.descripcion = tipo.descripcion || '';
        this.loading = false;
      },
      error: () => {
        this.toastCtrl.create({ message: 'No se pudo cargar el tipo de comida', duration: 2000, color: 'danger' }).then(t => t.present());
        this.loading = false;
      }
    });
  }

  guardar() {
    if (!this.nombre) {
      this.toastCtrl.create({ message: 'El nombre es obligatorio', duration: 2000, color: 'danger' }).then(t => t.present());
      return;
    }
    this.loading = true;
    this.comidasService.actualizarTipoComida(this.id, { nombre: this.nombre, descripcion: this.descripcion }).subscribe({
      next: () => {
        this.toastCtrl.create({ message: 'Tipo de comida actualizado', duration: 1500, color: 'success' }).then(t => t.present());
        this.loading = false;
      },
      error: () => {
        this.toastCtrl.create({ message: 'Error al actualizar', duration: 2000, color: 'danger' }).then(t => t.present());
        this.loading = false;
      }
    });
  }

  async eliminar() {
    const alert = await this.alertCtrl.create({
      header: '¿Eliminar tipo de comida?',
      message: 'Esta acción no se puede deshacer.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.comidasService.eliminarTipoComida(this.id).subscribe({
              next: () => {
                this.toastCtrl.create({ message: 'Tipo de comida eliminado', duration: 1500, color: 'success' }).then(t => t.present());
                this.router.navigate(['/admin/tipos-comida']);
              },
              error: () => {
                this.toastCtrl.create({ message: 'Error al eliminar', duration: 2000, color: 'danger' }).then(t => t.present());
              }
            });
          }
        }
      ]
    });
    await alert.present();
  }

  cancelar() {
    this.router.navigate(['/admin/tipos-comida']);
  }
} 