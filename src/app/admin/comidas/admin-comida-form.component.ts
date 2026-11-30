import { formatAdminCop } from '../admin-cop.pipe';
import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ComidasService, TipoComida } from 'src/app/services/comidas.service';

@Component({
  selector: 'app-admin-comida-form',
  templateUrl: './admin-comida-form.component.html',
  styleUrls: ['./admin-comida-form.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, IonicModule, FormsModule]
})
export class AdminComidaFormComponent implements OnInit {
  nombre = '';
  precio: number = 0;
  precioFormateado: string = '';
  tipo_comida_id: number|null = null;
  descripcion = '';
  tiposComida: TipoComida[] = [];
  loading = false;

  constructor(
    private comidasService: ComidasService,
    private router: Router,
    private toastCtrl: ToastController
  ) {}

  ngOnInit() {
    this.comidasService.getTiposComida().subscribe(tipos => {
      this.tiposComida = tipos;
    });
  }

  onPrecioInput(event: any) {
    let value = event.target.value.replace(/[^\d]/g, '');
    this.precio = value ? parseInt(value, 10) : 0;
    this.precioFormateado = this.precio ? formatAdminCop(this.precio) : '';
  }

  async guardar() {
    if (!this.nombre || !this.precio || !this.tipo_comida_id) {
      const toast = await this.toastCtrl.create({ message: 'Completa todos los campos obligatorios', duration: 2000, color: 'danger' });
      toast.present();
      return;
    }
    this.loading = true;
    const comida = {
      nombre: this.nombre,
      precio: this.precio,
      tipo_comida_id: this.tipo_comida_id,
      descripcion: this.descripcion || ''
    };
    console.log('Comida a enviar:', comida);
    this.comidasService.crearComida(comida).subscribe({
      next: () => {
        this.toastCtrl.create({ message: 'Comida creada', duration: 1500, color: 'success' }).then(t => {
          this.nombre = '';
          this.precio = 0;
          this.precioFormateado = '';
          this.tipo_comida_id = null;
          this.descripcion = '';
          this.loading = false;
        });
      },
      error: () => {
        this.toastCtrl.create({ message: 'Error al crear comida', duration: 2000, color: 'danger' }).then(t => t.present());
        this.loading = false;
      }
    });
  }

  cancelar() {
    this.router.navigate(['/admin/comidas']);
  }
} 