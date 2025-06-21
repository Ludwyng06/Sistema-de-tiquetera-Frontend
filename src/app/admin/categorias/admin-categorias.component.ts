import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController, AlertController } from '@ionic/angular';
import { Router } from '@angular/router';
import { CategoriaService } from '../../services/categoria.service';
import { Categoria } from '../../interfaces/categoria.interface';
import { addIcons } from 'ionicons';
import { add, refresh, createOutline, trashOutline } from 'ionicons/icons';

@Component({
  selector: 'app-admin-categorias',
  templateUrl: './admin-categorias.component.html',
  styleUrls: ['./admin-categorias.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class AdminCategoriasComponent implements OnInit {
  categorias: Categoria[] = [];
  loading = true;

  constructor(
    private categoriaService: CategoriaService,
    private router: Router,
    private toastController: ToastController,
    private alertController: AlertController
  ) {
    addIcons({ add, refresh, createOutline, trashOutline });
  }

  ngOnInit() {
    this.loadCategorias();
  }

  loadCategorias(event?: any) {
    this.loading = true;
    this.categoriaService.getAll().subscribe({
      next: (data) => {
        this.categorias = data;
        this.loading = false;
        if (event) {
          event.target.complete();
        }
      },
      error: () => {
        this.loading = false;
        this.presentToast('Error al cargar las categorías', 'danger');
        if (event) {
          event.target.complete();
        }
      }
    });
  }

  goToCreateCategoria() {
    this.router.navigate(['/admin/categorias/crear']);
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
} 