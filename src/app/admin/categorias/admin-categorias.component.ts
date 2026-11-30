import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController, AlertController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CategoriaService } from '../../services/categoria.service';
import { Categoria } from '../../interfaces/categoria.interface';
import { addIcons } from 'ionicons';
import { add, refresh, createOutline, trashOutline, chevronForwardOutline, searchOutline, closeCircleOutline } from 'ionicons/icons';

@Component({
  selector: 'app-admin-categorias',
  templateUrl: './admin-categorias.component.html',
  styleUrls: ['./admin-categorias.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, IonicModule, FormsModule]
})
export class AdminCategoriasComponent implements OnInit {
  categorias: Categoria[] = [];
  filteredCategorias: Categoria[] = [];
  searchTerm: string = '';
  loading = true;

  constructor(
    private categoriaService: CategoriaService,
    private router: Router,
    private toastController: ToastController,
    private alertController: AlertController
  ) {
    addIcons({ 
      add, 
      refresh, 
      createOutline, 
      trashOutline, 
      chevronForwardOutline, 
      searchOutline, 
      closeCircleOutline 
    });
  }

  ngOnInit() {
    this.loadCategorias();
  }

  loadCategorias(event?: any) {
    this.loading = true;
    this.categoriaService.getAll().subscribe({
      next: (data) => {
        this.categorias = data;
        this.filteredCategorias = [...data];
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

  filterCategorias() {
    if (!this.searchTerm.trim()) {
      this.filteredCategorias = [...this.categorias];
      return;
    }

    const searchLower = this.searchTerm.toLowerCase().trim();
    this.filteredCategorias = this.categorias.filter(categoria =>
      categoria.nombre.toLowerCase().includes(searchLower) ||
      (categoria.descripcion && categoria.descripcion.toLowerCase().includes(searchLower))
    );
  }

  clearSearch() {
    this.searchTerm = '';
    this.filteredCategorias = [...this.categorias];
  }

  goToCreateCategoria() {
    this.router.navigate(['/admin/categorias/crear']);
  }

  goToDetalle(categoriaId: string) {
    this.router.navigate(['/admin/categorias/detalle', categoriaId]);
  }

  async confirmDelete(categoria: Categoria) {
    const alert = await this.alertController.create({
      header: 'Confirmar eliminación',
      message: `¿Está seguro que desea eliminar la categoría "${categoria.nombre}"?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.deleteCategoria(categoria.id);
          }
        }
      ]
    });

    await alert.present();
  }

  deleteCategoria(categoriaId: string) {
    this.categoriaService.deleteCategoria(categoriaId).subscribe({
      next: () => {
        this.presentToast('Categoría eliminada exitosamente', 'success');
        this.loadCategorias();
      },
      error: () => {
        this.presentToast('Error al eliminar la categoría', 'danger');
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
} 