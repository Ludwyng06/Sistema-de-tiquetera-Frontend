import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, ToastController, AlertController } from '@ionic/angular';
import { ActivatedRoute, Router } from '@angular/router';
import { CategoriaService } from '../../services/categoria.service';
import { Categoria } from '../../interfaces/categoria.interface';
import { addIcons } from 'ionicons';
import { 
  refresh, 
  saveOutline, 
  trashOutline, 
  alertCircleOutline, 
  arrowBackOutline 
} from 'ionicons/icons';

@Component({
  selector: 'app-categoria-detalle',
  templateUrl: './categoria-detalle.component.html',
  styleUrls: ['./categoria-detalle.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, FormsModule, IonicModule]
})
export class CategoriaDetalleComponent implements OnInit {
  categoria: Categoria | null = null;
  categoriaId: string | null = null;
  loading = true;
  updating = false;
  deleting = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private categoriaService: CategoriaService,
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
    this.categoriaId = this.route.snapshot.paramMap.get('id');
    if (this.categoriaId) {
      this.loadCategoria();
    } else {
      this.loading = false;
    }
  }

  loadCategoria() {
    if (!this.categoriaId) return;
    
    this.loading = true;
    this.categoriaService.getById(this.categoriaId).subscribe({
      next: (categoria) => {
        this.categoria = categoria;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error al cargar categoría:', error);
        this.loading = false;
        this.categoria = null;
        this.presentToast('Error al cargar la categoría', 'danger');
      }
    });
  }

  updateCategoria() {
    if (!this.categoria || !this.categoriaId) return;

    // Validación del nombre
    if (!this.categoria.nombre || !this.categoria.nombre.trim()) {
      this.presentToast('El nombre de la categoría es requerido', 'danger');
      return;
    }

    this.updating = true;
    const categoriaData = {
      nombre: this.categoria.nombre.trim(),
      descripcion: this.categoria.descripcion?.trim() || ''
    };

    this.categoriaService.updateCategoria(this.categoriaId, categoriaData).subscribe({
      next: (categoriaActualizada) => {
        this.categoria = categoriaActualizada;
        this.updating = false;
        this.presentToast('Categoría actualizada exitosamente', 'success');
      },
      error: (error) => {
        console.error('Error al actualizar categoría:', error);
        this.updating = false;
        this.presentToast('Error al actualizar la categoría', 'danger');
      }
    });
  }

  async confirmDelete() {
    if (!this.categoria) return;

    const alert = await this.alertController.create({
      header: 'Confirmar eliminación',
      message: `¿Está completamente seguro que desea eliminar la categoría "${this.categoria.nombre}"? Esta acción no se puede deshacer.`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Sí, eliminar',
          role: 'destructive',
          handler: () => {
            this.deleteCategoria();
          }
        }
      ]
    });

    await alert.present();
  }

  deleteCategoria() {
    if (!this.categoriaId) return;

    this.deleting = true;
    this.categoriaService.deleteCategoria(this.categoriaId).subscribe({
      next: () => {
        this.deleting = false;
        this.presentToast('Categoría eliminada exitosamente', 'success');
        this.router.navigate(['/admin/categorias']);
      },
      error: (error) => {
        console.error('Error al eliminar categoría:', error);
        this.deleting = false;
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