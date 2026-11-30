import { AdminCopPipe, formatAdminCop } from '../admin-cop.pipe';
import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController, AlertController, LoadingController } from '@ionic/angular';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductoService } from '../../services/producto.service';
import { Producto } from '../../interfaces/producto.interface';
import { CategoriaService } from '../../services/categoria.service';
import { Categoria } from '../../interfaces/categoria.interface';
import { addIcons } from 'ionicons';
import { 
  createOutline, 
  trashOutline, 
  saveOutline, 
  arrowBackOutline, 
  checkmarkCircleOutline,
  closeCircleOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-producto-detalle',
  templateUrl: './producto-detalle.component.html',
  styleUrls: ['./producto-detalle.component.scss'],
  standalone: true,
  imports: [AdminCopPipe, AdminSessionComponent, CommonModule, IonicModule, FormsModule, ReactiveFormsModule]
})
export class ProductoDetalleComponent implements OnInit {
  producto: Producto | null = null;
  categorias: Categoria[] = [];
  productoForm: FormGroup;
  loading = true;
  isEditing = false;
  formattedPrice = '';

  // Type guard para verificar si categoria es un objeto Categoria
  private isCategoriaObject(categoria: any): categoria is Categoria {
    return categoria && typeof categoria === 'object' && 'id' in categoria && 'nombre' in categoria;
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private productoService: ProductoService,
    private categoriaService: CategoriaService,
    private toastController: ToastController,
    private alertController: AlertController,
    private loadingController: LoadingController,
    private formBuilder: FormBuilder
  ) {
    addIcons({ 
      createOutline, 
      trashOutline, 
      saveOutline, 
      arrowBackOutline, 
      checkmarkCircleOutline,
      closeCircleOutline
    });

    this.productoForm = this.formBuilder.group({
      nombre: ['', [Validators.required, Validators.minLength(2)]],
      descripcion: [''],
      precio: [0, [Validators.required, Validators.min(0)]],
      categoria: ['', Validators.required],
      disponible: [true]
    });
  }

  ngOnInit() {
    const productId = this.route.snapshot.paramMap.get('id');
    if (productId) {
      // Cargar categorías primero, luego el producto
      this.loadCategorias().then(() => {
        this.loadProducto(productId);
      });
    } else {
      this.router.navigate(['/admin/productos']);
    }
  }

  async loadProducto(id: string) {
    this.loading = true;
    try {
      this.productoService.getProductoById(id).subscribe({
        next: (producto) => {
          if (producto) {
            this.producto = producto;
            this.populateForm();
          } else {
            this.showToast('Producto no encontrado', 'danger');
            this.router.navigate(['/admin/productos']);
          }
          this.loading = false;
        },
        error: (error) => {
          console.error('Error al cargar producto:', error);
          this.showToast('Error al cargar el producto', 'danger');
          this.router.navigate(['/admin/productos']);
        }
      });
    } catch (error) {
      console.error('Error:', error);
      this.loading = false;
    }
  }

  loadCategorias(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.categoriaService.getAll().subscribe({
        next: (categorias) => {
          this.categorias = categorias;
          
          // Si no hay categorías, mostrar mensaje de error
          if (this.categorias.length === 0) {
            this.showToast('No hay categorías disponibles. Contacte al administrador.', 'warning');
            this.categorias = [];
          }
          
          resolve();
        },
        error: (error) => {
          console.error('Error al cargar categorías:', error);
          this.showToast('Error al cargar categorías desde el servidor', 'danger');
          this.categorias = [];
          resolve(); // Resolvemos aunque haya error para no bloquear el componente
        }
      });
    });
  }

  populateForm() {
    if (this.producto) {
      // Determinar qué campo de categoría usar
      let categoriaId = '';
      
      // Si categoria es un objeto, usar su ID
      if (this.isCategoriaObject(this.producto.categoria)) {
        categoriaId = this.producto.categoria.id;
      } 
      // Si categoria es un string, usarlo directamente
      else if (this.producto.categoria && typeof this.producto.categoria === 'string') {
        categoriaId = this.producto.categoria;
      }
      // Fallback a categoriaid
      else if (this.producto.categoriaid) {
        categoriaId = this.producto.categoriaid;
      }
      
      // Si la categoría del producto es un nombre, buscar el ID correspondiente
      if (this.categorias.length > 0 && categoriaId) {
        const categoriaEncontrada = this.categorias.find(cat => 
          cat.nombre === categoriaId || cat.id === categoriaId
        );
        if (categoriaEncontrada) {
          categoriaId = categoriaEncontrada.id;
        }
      }
      
      this.productoForm.patchValue({
        nombre: this.producto.nombre,
        descripcion: this.producto.descripcion,
        precio: this.producto.precio,
        categoria: categoriaId,
        disponible: this.producto.disponible
      });
      
      this.formatPrice(this.producto.precio);
    }
  }

  toggleEdit() {
    this.isEditing = !this.isEditing;
    if (!this.isEditing) {
      // Cancelar edición - restaurar valores originales
      this.populateForm();
    }
  }

  onPriceInput(event: any) {
    const input = event.target.value;
    const numericValue = input.replace(/[^0-9]/g, '');
    const price = parseInt(numericValue) || 0;
    
    this.productoForm.patchValue({ precio: price });
    this.formatPrice(price);
  }

  formatPrice(price: number) {
    this.formattedPrice = price > 0 ? formatAdminCop(price) : '';
  }

  async guardarCambios() {
    if (this.productoForm.valid && this.producto) {
      const loading = await this.loadingController.create({
        message: 'Guardando cambios...',
      });
      await loading.present();

      // Preparar los datos para enviar al backend
      const formValue = this.productoForm.value;
      
      // Validar y convertir el precio
      let precio = parseFloat(formValue.precio);
      if (isNaN(precio) || precio < 0) {
        this.showToast('El precio debe ser un número válido mayor o igual a 0', 'warning');
        await loading.dismiss();
        return;
      }
      
      // Validar categoría
      if (!formValue.categoria || formValue.categoria.trim() === '') {
        this.showToast('Por favor seleccione una categoría', 'warning');
        await loading.dismiss();
        return;
      }
      
      const updatedProducto = {
        nombre: formValue.nombre.trim(),
        descripcion: formValue.descripcion ? formValue.descripcion.trim() : '',
        precio: precio,
        categoriaId: formValue.categoria, // Mapear 'categoria' a 'categoriaId'
        disponible: Boolean(formValue.disponible)
      };

      this.productoService.updateProducto(this.producto.id, updatedProducto).subscribe({
        next: async (producto) => {
          this.producto = producto;
          this.isEditing = false;
          
          // Refrescar el formulario con los datos actualizados
          this.populateForm();
          
          await loading.dismiss();
          this.showToast('Producto actualizado exitosamente', 'success');
        },
        error: async (error) => {
          console.error('Error al actualizar producto:', error);
          await loading.dismiss();
          this.showToast('Error al actualizar el producto', 'danger');
        }
      });
    } else {
      this.showToast('Por favor complete todos los campos requeridos', 'warning');
    }
  }

  async confirmarEliminar() {
    const alert = await this.alertController.create({
      header: 'Confirmar eliminación',
      message: `¿Está seguro de que desea eliminar el producto "${this.producto?.nombre}"? Esta acción no se puede deshacer.`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
          cssClass: 'secondary'
        },
        {
          text: 'Eliminar',
          cssClass: 'danger',
          handler: () => {
            this.eliminarProducto();
          }
        }
      ]
    });

    await alert.present();
  }

  async eliminarProducto() {
    if (!this.producto) return;

    const loading = await this.loadingController.create({
      message: 'Eliminando producto...',
    });
    await loading.present();

    this.productoService.deleteProducto(this.producto.id).subscribe({
      next: async () => {
        await loading.dismiss();
        this.showToast('Producto eliminado exitosamente', 'success');
        this.router.navigate(['/admin/productos']);
      },
      error: async (error) => {
        console.error('Error al eliminar producto:', error);
        await loading.dismiss();
        this.showToast('Error al eliminar el producto', 'danger');
      }
    });
  }

  async showToast(message: string, color: string) {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      color,
      position: 'top'
    });
    toast.present();
  }

  volver() {
    this.router.navigate(['/admin/productos']);
  }

  getCategoriaName(): string {
    // Si el producto tiene la relación categoria cargada como objeto, usarla directamente
    if (this.producto?.categoria && this.isCategoriaObject(this.producto.categoria)) {
      return this.producto.categoria.nombre;
    }
    
    // Si categoria es un string, buscar en las categorías disponibles
    if (this.producto?.categoria && typeof this.producto.categoria === 'string') {
      const categoria = this.categorias.find(c => c.id === this.producto!.categoria || c.nombre === this.producto!.categoria);
      return categoria ? categoria.nombre : this.producto.categoria;
    }
    
    // Fallback a categoriaid si existe
    if (this.producto?.categoriaid) {
      const categoria = this.categorias.find(c => c.id === this.producto!.categoriaid || c.nombre === this.producto!.categoriaid);
      return categoria ? categoria.nombre : this.producto.categoriaid;
    }
    
    return 'Sin categoría';
  }

  getFormErrors(): any {
    let formErrors: any = {};
    Object.keys(this.productoForm.controls).forEach(key => {
      const controlErrors = this.productoForm.get(key)?.errors;
      if (controlErrors) {
        formErrors[key] = controlErrors;
      }
    });
    return formErrors;
  }
} 