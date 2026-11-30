import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TiqueteraService, Tiquetera } from '../../services/tiquetera.service';

@Component({
  selector: 'app-tiquetera-editar',
  templateUrl: './tiquetera-editar.component.html',
  styleUrls: ['./tiquetera-editar.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, IonicModule, ReactiveFormsModule]
})
export class TiqueteraEditarComponent implements OnInit {
  editForm: FormGroup;
  tiquetera: Tiquetera | null = null;
  loading = true;
  saving = false;
  error: string | null = null;
  success: string | null = null;
  tiqueteraId: string = '';
  minDate: string = new Date().toISOString();

  constructor(
    private formBuilder: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private tiqueteraService: TiqueteraService
  ) {
    this.editForm = this.formBuilder.group({
      activa: [true, Validators.required],
      fechaVencimiento: [null]
    });
  }

  ngOnInit() {
    this.tiqueteraId = this.route.snapshot.paramMap.get('id') || '';
    if (this.tiqueteraId) {
      this.loadTiquetera();
    } else {
      this.error = 'ID de tiquetera no válido';
      this.loading = false;
    }
  }

  loadTiquetera() {
    this.loading = true;
    this.error = null;

    this.tiqueteraService.getTiqueteraById(this.tiqueteraId).subscribe({
      next: (tiquetera) => {
        this.tiquetera = tiquetera;
        this.populateForm();
        this.loading = false;
        console.log('Tiquetera cargada para edición:', tiquetera);
      },
      error: (error) => {
        console.error('Error al cargar tiquetera:', error);
        this.error = 'Error al cargar la tiquetera. Por favor, intente nuevamente.';
        this.loading = false;
      }
    });
  }

  populateForm() {
    if (this.tiquetera) {
      this.editForm.patchValue({
        activa: this.tiquetera.activo,
        fechaVencimiento: this.tiquetera.fechaVencimiento ? 
          new Date(this.tiquetera.fechaVencimiento).toISOString() : null
      });
    }
  }

  onSubmit() {
    if (this.editForm.valid && this.tiquetera) {
      this.saving = true;
      this.error = null;
      this.success = null;

      const updateData = {
        activa: this.editForm.get('activa')?.value,
        fechaVencimiento: this.editForm.get('fechaVencimiento')?.value ? 
          new Date(this.editForm.get('fechaVencimiento')?.value) : undefined
      };

      this.tiqueteraService.updateTiquetera(this.tiqueteraId, updateData).subscribe({
        next: (updatedTiquetera) => {
          this.tiquetera = updatedTiquetera;
          this.success = 'Tiquetera actualizada exitosamente';
          this.saving = false;
          console.log('Tiquetera actualizada:', updatedTiquetera);
          
          // Redirigir a los detalles después de 2 segundos
          setTimeout(() => {
            this.router.navigate(['/admin/tiqueteras/detalle', this.tiqueteraId]);
          }, 2000);
        },
        error: (error) => {
          console.error('Error al actualizar tiquetera:', error);
          this.error = 'Error al actualizar la tiquetera. Por favor, intente nuevamente.';
          this.saving = false;
        }
      });
    }
  }

  // Métodos auxiliares para el template
  isFormDisabled(): boolean {
    return this.editForm.invalid || this.saving || !!this.success;
  }

  isSaveButtonDisabled(): boolean {
    return this.saving;
  }

  hasFechaVencimiento(): boolean {
    return !!this.editForm.get('fechaVencimiento')?.value;
  }

  getFechaVencimientoFormatted(): string {
    const fecha = this.editForm.get('fechaVencimiento')?.value;
    return fecha ? new Date(fecha).toLocaleDateString('es-ES') : '';
  }

  clearFechaVencimiento(): void {
    this.editForm.patchValue({ fechaVencimiento: null });
  }

  getSaveButtonText(): string {
    return this.saving ? 'Guardando...' : 'Guardar Cambios';
  }

  getColorEstado(): string {
    if (!this.tiquetera) return 'medium';
    
    switch (this.tiquetera.estado) {
      case 'activa': return 'success';
      case 'vencida': return 'warning';
      case 'agotada': return 'danger';
      case 'cancelada': return 'medium';
      case 'inactiva': return 'medium';
      default: return 'medium';
    }
  }

  verDetalle() {
    this.router.navigate(['/admin/tiqueteras/detalle', this.tiqueteraId]);
  }

  volver() {
    this.router.navigate(['/admin/tiqueteras']);
  }
} 