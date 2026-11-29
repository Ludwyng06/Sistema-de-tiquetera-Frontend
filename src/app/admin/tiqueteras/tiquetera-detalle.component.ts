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
  imports: [CommonModule, IonicModule, ReactiveFormsModule, FormsModule]
})
export class TiqueteraDetalleComponent implements OnInit {
  tiquetera: Tiquetera | null = null;
  movimientos: MovimientoTiquetera[] = [];
  tiqueteraId: string = '';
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
        this.error = 'Error al cargar la tiquetera. Por favor, intente nuevamente.';
        this.loading = false;
      }
    });
  }

  loadMovimientos() {
    this.loadingMovimientos = true;

    this.tiqueteraService.getMovimientos(this.tiqueteraId).subscribe({
      next: (movimientos) => {
        this.movimientos = movimientos;
        this.loadingMovimientos = false;
        console.log('Movimientos cargados:', movimientos);
      },
      error: (error) => {
        console.error('Error al cargar movimientos:', error);
        this.loadingMovimientos = false;
        // No mostrar error para movimientos, usar datos mock como fallback
        this.movimientos = this.tiqueteraService.getMovimientosMock(this.tiqueteraId);
      }
    });
  }

  segmentChanged(event: any) {
    this.activeTab = event.detail.value;
  }

  saveChanges() {
    if (this.tiqueteraForm.invalid) return;
    
    this.formLoading = true;
    const formData = this.tiqueteraForm.value;
    
    // En un entorno real, usaríamos:
    // this.tiqueteraService.updateTiquetera(this.tiqueteraId, formData).subscribe(...)
    
    // Simulamos actualización
    setTimeout(() => {
      if (this.tiquetera) {
        this.tiquetera.activo = formData.activa;
        this.tiquetera.fechaVencimiento = formData.fechaVencimiento;
        this.tiquetera.estado = formData.activa ? 'activa' : 'inactiva';
      }
      this.formLoading = false;
      // Mostrar mensaje de éxito
    }, 800);
  }

  cargarSaldo() {
    if (this.cargarSaldoForm.invalid || !this.tiquetera || this.formLoading) return;

    const monto = Number(this.cargarSaldoForm.value.monto);
    if (!Number.isFinite(monto) || monto <= 0) {
      this.errorMessage = 'El monto debe ser un número positivo';
      return;
    }
    
    this.formLoading = true;
    const formData = { ...this.cargarSaldoForm.value, monto };
    
    // En un entorno real, usaríamos:
    // this.tiqueteraService.cargarSaldo(this.tiqueteraId, {
    //   monto: formData.monto,
    //   descripcion: formData.descripcion || 'Carga de saldo'
    // }).subscribe(...)
    
    // Simulamos carga de saldo
    setTimeout(() => {
      if (this.tiquetera) {
        // Añadir un nuevo movimiento al historial
        this.movimientos.unshift({
          id: 'temp-' + new Date().getTime(),
          tiquetera_id: this.tiqueteraId,
          tipo: 'carga',
          monto: formData.monto,
          saldoAnterior: this.tiquetera.saldoDisponible,
          saldoNuevo: Number(this.tiquetera.saldoDisponible) + monto,
          descripcion: formData.descripcion || 'Carga de saldo',
          usuario_id: 'admin-id',
          fecha: new Date()
        });
        
        // Actualizar saldo de la tiquetera
        this.tiquetera.saldoDisponible = Number(this.tiquetera.saldoDisponible) + monto;
        this.tiquetera.total_asignado = Number(this.tiquetera.total_asignado) + monto;
      }
      
      this.formLoading = false;
      this.cargarSaldoForm.reset();
      // Mostrar mensaje de éxito
    }, 800);
  }

  getPorcentajeDisponible(): number {
    if (!this.tiquetera || !this.tiquetera.saldoInicial || this.tiquetera.saldoInicial === 0) {
      return 0;
    }
    return Math.round((this.tiquetera.saldoDisponible / this.tiquetera.saldoInicial) * 100);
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
