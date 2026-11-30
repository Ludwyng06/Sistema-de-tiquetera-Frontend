import { AdminCopPipe } from '../admin-cop.pipe';
import { AdminSessionComponent } from '../admin-session.component';
import { apiErrorMessage, PendingMutation } from '../../services/api-feedback';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TiqueteraService, Tiquetera, MovimientoTiquetera } from '../../services/tiquetera.service';
import { addIcons } from 'ionicons';
import { eye, create, refresh, flash, addCircle, card } from 'ionicons/icons';

@Component({
  selector: 'app-tiquetera-detalle',
  templateUrl: './tiquetera-detalle.component.html',
  styleUrls: ['./tiquetera-detalle.component.scss'],
  standalone: true,
  imports: [AdminCopPipe, AdminSessionComponent, CommonModule, IonicModule, ReactiveFormsModule, FormsModule]
})
export class TiqueteraDetalleComponent implements OnInit {
  tiquetera: Tiquetera | null = null;
  movimientos: MovimientoTiquetera[] = [];
  tiqueteraId: string = '';
  private mutation = new PendingMutation();
  successMessage = '';
  movimientosError = '';
  loading = true;
  formLoading = false;
  tiqueteraForm: FormGroup;
  cargarSaldoForm: FormGroup;
  errorMessage = '';
  activeTab = 'info';
  loadingMovimientos = false;
  error: string | null = null;

  constructor(
    private tiqueteraService: TiqueteraService,
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder
  ) {
    addIcons({ eye, create, refresh, flash, addCircle, card });
    this.tiqueteraForm = this.fb.group({
      activa: [true],
      fechaVencimiento: [null]
    });

    this.cargarSaldoForm = this.fb.group({
      monto: [null, [Validators.required, Validators.min(1)]],
      descripcion: ['']
    });
  }

  ngOnInit() {
    this.tiqueteraId = this.route.snapshot.paramMap.get('id') || '';
    if (this.tiqueteraId) {
      this.loadTiquetera();
      this.loadMovimientos();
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
        this.loading = false;
        console.log('Tiquetera cargada:', tiquetera);
        if (this.tiquetera) {
          this.tiqueteraForm.patchValue({
            activa: this.tiquetera.activo,
            fechaVencimiento: this.tiquetera.fechaVencimiento
          });
        }
      },
      error: (error) => {
        console.error('Error al cargar tiquetera:', error);
        this.error = apiErrorMessage(error);
        this.loading = false;
      }
    });
  }

  loadMovimientos() {
    this.loadingMovimientos = true;
    this.movimientosError = '';

    this.tiqueteraService.getMovimientos(this.tiqueteraId).subscribe({
      next: (movimientos) => {
        this.movimientos = movimientos;
        this.loadingMovimientos = false;
        console.log('Movimientos cargados:', movimientos);
      },
      error: (error) => {
        console.error('Error al cargar movimientos:', error);
        this.loadingMovimientos = false;
        this.movimientosError = apiErrorMessage(error);
      }
    });
  }

  segmentChanged(event: any) {
    this.activeTab = event.detail.value;
  }

  saveChanges() {
    if (this.tiqueteraForm.invalid || this.formLoading) return;
    this.formLoading = true;
    this.errorMessage = '';
    this.tiqueteraService.updateTiquetera(this.tiqueteraId, this.tiqueteraForm.value).subscribe({
      next: value => { this.tiquetera = value; this.formLoading = false; this.successMessage = 'Tiquetera actualizada.'; },
      error: error => { this.errorMessage = apiErrorMessage(error); this.formLoading = false; }
    });
  }

  cargarSaldo() {
    if (this.cargarSaldoForm.invalid || !this.tiquetera || this.formLoading || this.loading) return;
    const monto = Number(this.cargarSaldoForm.value.monto);
    if (!Number.isSafeInteger(monto) || monto <= 0) {
      this.errorMessage = 'Ingrese una cantidad entera de tickets mayor a cero.';
      return;
    }
    const data = { monto, descripcion: this.cargarSaldoForm.value.descripcion || 'Carga de tickets' };
    this.formLoading = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.tiqueteraService.cargarSaldo(this.tiqueteraId, data, this.mutation.keyFor(data)).subscribe({
      next: value => {
        this.tiquetera = value;
        this.mutation.reset();
        this.formLoading = false;
        this.successMessage = 'Tickets cargados correctamente.';
        this.cargarSaldoForm.reset();
        this.loadMovimientos();
      },
      error: error => { this.errorMessage = apiErrorMessage(error); this.formLoading = false; }
    });
  }

  getPorcentajeDisponible(): number {
    if (!this.tiquetera || !this.tiquetera.total_asignado || this.tiquetera.total_asignado === 0) {
      return 0;
    }
    return Math.round((this.tiquetera.saldoDisponible / this.tiquetera.total_asignado) * 100);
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

  getIconoTipoMovimiento(tipo: string): string {
    switch (tipo) {
      case 'carga': return 'add-circle';
      case 'consumo': return 'remove-circle';
      case 'ajuste': return 'create-circle';
      default: return 'help-circle';
    }
  }

  getColorTipoMovimiento(tipo: string): string {
    switch (tipo) {
      case 'carga': return 'success';
      case 'consumo': return 'danger';
      case 'ajuste': return 'warning';
      default: return 'medium';
    }
  }

  editarTiquetera() {
    this.router.navigate(['/admin/tiqueteras/editar', this.tiqueteraId]);
  }

  volver() {
    this.router.navigate(['/admin/tiqueteras']);
  }

  recargar() {
    this.loadTiquetera();
    this.loadMovimientos();
  }
}
