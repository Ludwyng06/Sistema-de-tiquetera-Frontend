import { AdminSessionComponent } from '../admin-session.component';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { IonicModule, ToastController, NavController } from '@ionic/angular';
import { CategoriaService } from '../../services/categoria.service';
import { addIcons } from 'ionicons';
import { arrowBack } from 'ionicons/icons';

@Component({
  selector: 'app-categoria-crear',
  templateUrl: './categoria-crear.component.html',
  styleUrls: ['./categoria-crear.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, IonicModule, ReactiveFormsModule]
})
export class CategoriaCrearComponent {
  categoriaForm: FormGroup;
  isSaving = false;

  constructor(
    private fb: FormBuilder,
    private categoriaService: CategoriaService,
    private toastController: ToastController,
    private navCtrl: NavController
  ) {
    addIcons({ arrowBack });
    this.categoriaForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      descripcion: ['']
    });
  }

  async submitForm() {
    if (this.categoriaForm.invalid) {
      this.categoriaForm.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    this.categoriaService.createCategoria(this.categoriaForm.value).subscribe({
      next: () => {
        this.presentToast('Categoría creada con éxito', 'success');
        this.isSaving = false;
        this.navCtrl.back();
      },
      error: () => {
        this.presentToast('Error al crear la categoría', 'danger');
        this.isSaving = false;
      }
    });
  }

  async presentToast(message: string, color: 'success' | 'danger') {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      position: 'top',
      color: color
    });
    toast.present();
  }

  volver() {
    this.navCtrl.back();
  }
} 