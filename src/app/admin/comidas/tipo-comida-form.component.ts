import { AdminSessionComponent } from '../admin-session.component';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ComidasService } from 'src/app/services/comidas.service';

@Component({
  selector: 'app-tipo-comida-form',
  templateUrl: './tipo-comida-form.component.html',
  styleUrls: ['./tipo-comida-form.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, IonicModule, FormsModule]
})
export class TipoComidaFormComponent {
  nombre = '';
  descripcion = '';
  loading = false;

  constructor(
    private comidasService: ComidasService,
    private toastCtrl: ToastController,
    private router: Router
  ) {}

  guardar() {
    if (!this.nombre) {
      this.toastCtrl.create({ message: 'El nombre es obligatorio', duration: 2000, color: 'danger' }).then(t => t.present());
      return;
    }
    this.loading = true;
    this.comidasService.crearTipoComida({ nombre: this.nombre, descripcion: this.descripcion }).subscribe({
      next: () => {
        this.toastCtrl.create({ message: 'Tipo de comida creado', duration: 1500, color: 'success' }).then(t => t.present());
        this.router.navigate(['/admin/tipos-comida']);
        this.loading = false;
      },
      error: () => {
        this.toastCtrl.create({ message: 'Error al crear tipo de comida', duration: 2000, color: 'danger' }).then(t => t.present());
        this.loading = false;
      }
    });
  }

  cancelar() {
    this.router.navigate(['/admin/tipos-comida']);
  }
} 