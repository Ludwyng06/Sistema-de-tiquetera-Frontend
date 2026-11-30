import { AdminCopPipe } from '../admin-cop.pipe';
import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, IonModal, ToastController, AlertController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ProductoService } from '../../services/producto.service';
import { Producto } from '../../interfaces/producto.interface';
import { addIcons } from 'ionicons';
import { addCircleOutline, trashOutline, createOutline, closeCircleOutline, eyeOutline, searchOutline, refresh, add, chevronForwardOutline, alertCircleOutline } from 'ionicons/icons';

@Component({
  selector: 'app-admin-productos',
  templateUrl: './admin-productos.component.html',
  styleUrls: ['./admin-productos.component.scss'],
  standalone: true,
  imports: [AdminCopPipe, AdminSessionComponent, CommonModule, IonicModule, FormsModule]
})
export class AdminProductosComponent implements OnInit {
  @ViewChild('editModal') editModal!: IonModal;
  
  productos: Producto[] = [];
  filteredProductos: Producto[] = [];
  newProducto: Partial<Producto> = { disponible: true };
  editingProducto: Partial<Producto> | null = null;
  searchTerm: string = '';
  loading: boolean = true;
  error: string | null = null;

  constructor(
    private productoService: ProductoService,
    private toastController: ToastController,
    private alertController: AlertController,
    private router: Router
  ) {
    addIcons({ addCircleOutline, trashOutline, createOutline, closeCircleOutline, eyeOutline, searchOutline, refresh, add, chevronForwardOutline, alertCircleOutline });
  }

  ngOnInit() {
    this.loadProductos();
  }

  loadProductos() {
    this.loading = true;
    this.error = null;
    this.productoService.getProductos().subscribe({
      next: (data) => {
        this.productos = data;
        this.filterProductos(); // Aplicar filtro actual después de cargar
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar productos:', err);
        this.error = 'No se pudieron cargar los productos. Verifique la conexión con el servidor.';
        this.loading = false;
      }
    });
  }

  recargar() {
    this.loadProductos();
  }

  filterProductos() {
    if (!this.searchTerm.trim()) {
      this.filteredProductos = this.productos;
      return;
    }
    
    const term = this.searchTerm.toLowerCase().trim();
    this.filteredProductos = this.productos.filter(p => {
      const nombreMatch = p.nombre.toLowerCase().includes(term);
      const descripcionMatch = p.descripcion.toLowerCase().includes(term);
      
      let categoriaMatch = false;
      if (p.categoria) {
        if (typeof p.categoria === 'string') {
          categoriaMatch = p.categoria.toLowerCase().includes(term);
        } else if (typeof p.categoria === 'object' && (p.categoria as any).nombre) {
          categoriaMatch = (p.categoria as any).nombre.toLowerCase().includes(term);
        }
      }
      
      const categoriaidMatch = p.categoriaid ? p.categoriaid.toLowerCase().includes(term) : false;
      
      return nombreMatch || descripcionMatch || categoriaMatch || categoriaidMatch;
    });
  }

  clearSearch() {
    this.searchTerm = '';
    this.filteredProductos = this.productos;
  }

  openEditModal(producto: Producto) {
    this.editingProducto = { ...producto };
    this.editModal.present();
  }

  closeEditModal() {
    this.editModal.dismiss();
    this.editingProducto = null;
  }

  async saveProducto() {
    if (!this.editingProducto || !this.editingProducto.id) {
      return;
    }
    
    try {
      await this.productoService.updateProducto(this.editingProducto.id, this.editingProducto).toPromise();
      this.presentToast('Producto actualizado con éxito', 'success');
      this.closeEditModal();
      this.loadProductos();
    } catch (error) {
      console.error('Error al actualizar producto:', error);
      this.presentToast('Error al actualizar el producto', 'danger');
    }
  }

  async deleteProducto(producto: Producto) {
    const alert = await this.alertController.create({
      header: 'Confirmar eliminación',
      message: `¿Está seguro de eliminar el producto "${producto.nombre}"?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          handler: async () => {
            try {
              await this.productoService.deleteProducto(producto.id).toPromise();
              this.presentToast('Producto eliminado con éxito', 'success');
              this.loadProductos();
            } catch (error) {
              console.error('Error al eliminar producto:', error);
              this.presentToast('Error al eliminar el producto', 'danger');
            }
          }
        }
      ]
    });
    await alert.present();
  }

  async presentToast(message: string, color: 'success' | 'danger') {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      color: color,
    });
    toast.present();
  }

  goToCreateProducto() {
    this.router.navigate(['/admin/productos/crear']);
  }

  goToProductoDetalle(id: string) {
    this.router.navigate(['/admin/productos/detalle', id]);
  }

  goToCategorias() {
    this.router.navigate(['/admin/categorias']);
  }
} 