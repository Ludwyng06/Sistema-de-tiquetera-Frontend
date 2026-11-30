import { formatAdminCop } from '../admin-cop.pipe';
import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController, AlertController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { ComidasService } from 'src/app/services/comidas.service';

@Component({
  selector: 'app-admin-comida-detalle',
  templateUrl: './admin-comida-detalle.component.html',
  styleUrls: ['./admin-comida-detalle.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, IonicModule, FormsModule]
})
export class AdminComidaDetalleComponent implements OnInit {
  id!: number;
  nombre = '';
  precio: number = 0;
  precioFormateado: string = '';
  tipo_comida_id: number|null = null;
  descripcion = '';
  tiposComida: any[] = [];
  loading = false;

  constructor(
    private route: ActivatedRoute,
    public router: Router,
    private comidasService: ComidasService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController
  ) {}

  ngOnInit() {
    this.id = +this.route.snapshot.paramMap.get('id')!;
    this.cargarComida();
    this.cargarTiposComida();
  }

  cargarComida() {
    this.loading = true;
    this.comidasService.getComida(this.id).subscribe({
      next: (comida) => {
        this.nombre = comida.nombre;
        this.precio = comida.precio;
        this.precioFormateado = this.precio ? formatAdminCop(this.precio) : '';
        this.tipo_comida_id = comida.tipoComida?.id || null;
        this.descripcion = comida.descripcion || '';
        this.loading = false;
      },
      error: () => {
        this.toastCtrl.create({ message: 'No se pudo cargar la comida', duration: 2000, color: 'danger' }).then(t => t.present());
        this.loading = false;
      }
    });
  }

  cargarTiposComida() {
    this.comidasService.getTiposComida().subscribe({
      next: (tipos) => this.tiposComida = tipos,
      error: () => this.tiposComida = []
    });
  }

  onPrecioInput(event: any) {
    let value = event.target.value.replace(/[^\d]/g, '');
    this.precio = value ? parseInt(value, 10) : 0;
    this.precioFormateado = this.precio ? formatAdminCop(this.precio) : '';
  }

  guardar() {
    if (!this.nombre || !this.precio || !this.tipo_comida_id) {
      this.toastCtrl.create({ message: 'Completa todos los campos obligatorios', duration: 2000, color: 'danger' }).then(t => t.present());
      return;
    }
    this.loading = true;
    const comida = {
      nombre: this.nombre,
      precio: this.precio,
      tipo_comida_id: this.tipo_comida_id,
      descripcion: this.descripcion || ''
    };
    this.comidasService.actualizarComida(this.id, comida).subscribe({
      next: () => {
        this.toastCtrl.create({ message: 'Comida actualizada', duration: 1500, color: 'success' }).then(t => t.present());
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
      header: '¿Eliminar comida?',
      message: 'Esta acción no se puede deshacer.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.comidasService.eliminarComida(this.id).subscribe({
              next: () => {
                this.toastCtrl.create({ message: 'Comida eliminada', duration: 1500, color: 'success' }).then(t => t.present());
                this.router.navigate(['/admin/comidas']);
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
} 