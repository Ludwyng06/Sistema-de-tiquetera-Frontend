import { formatAdminCop } from '../admin-cop.pipe';
import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { IonicModule, ToastController, NavController } from '@ionic/angular';
import { ProductoService } from '../../services/producto.service';
import { CategoriaService } from '../../services/categoria.service';
import { Categoria } from '../../interfaces/categoria.interface';
import { addIcons } from 'ionicons';
import { arrowBack } from 'ionicons/icons';

@Component({
  selector: 'app-producto-crear',
  templateUrl: './producto-crear.component.html',
  styleUrls: ['./producto-crear.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, IonicModule, ReactiveFormsModule]
})
export class ProductoCrearComponent implements OnInit {
  productoForm: FormGroup;
  categorias: Categoria[] = [];
  isSaving = false;
  formattedPrice: string = '';

  constructor(
    private fb: FormBuilder,
    private productoService: ProductoService,
    private categoriaService: CategoriaService,
    private toastController: ToastController,
    private navCtrl: NavController
  ) {
    addIcons({ arrowBack });
    this.productoForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      descripcion: ['', [Validators.required, Validators.minLength(10)]],
      precio: [null, [Validators.required, Validators.min(0)]],
      disponible: [true, Validators.required],
      categoriaId: [null, Validators.required]
    });
  }

  ngOnInit() {
    this.loadCategorias();
    const initialPrice = this.productoForm.get('precio')?.value;
    if (initialPrice) {
      this.formattedPrice = this.formatPrice(initialPrice);
    }
  }

  loadCategorias() {
    this.categoriaService.getAll().subscribe({
      next: (data: Categoria[]) => this.categorias = data,
      error: () => this.presentToast('Error al cargar las categorías', 'danger')
    });
  }

  onPriceInput(event: any) {
    const rawValue = event.target.value;
    const numericValue = parseInt(rawValue.replace(/[^0-9]/g, ''), 10);

    if (!isNaN(numericValue)) {
      this.productoForm.get('precio')?.setValue(numericValue);
      this.formattedPrice = this.formatPrice(numericValue);
    } else {
      this.productoForm.get('precio')?.setValue(null);
      this.formattedPrice = '';
    }
    event.target.value = this.formattedPrice;
  }

  private formatPrice(value: number): string {
    if (value === null || value === undefined) return '';
    return formatAdminCop(value);
  }

  async submitForm() {
    if (this.productoForm.invalid) {
      this.productoForm.markAllAsTouched();
      this.presentToast('Por favor, complete todos los campos requeridos', 'danger');
      return;
    }

    this.isSaving = true;
    const formData = this.productoForm.value;

    this.productoService.createProducto(formData).subscribe({
      next: () => {
        this.presentToast('Producto creado con éxito', 'success');
        this.isSaving = false;
        this.navCtrl.back();
      },
      error: (error) => {
        console.error('Error al crear producto:', error);
        this.presentToast('Hubo un error al crear el producto', 'danger');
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