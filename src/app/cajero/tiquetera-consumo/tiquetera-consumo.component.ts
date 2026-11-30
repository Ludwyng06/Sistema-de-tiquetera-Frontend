import { RestaurantSessionComponent } from '../../mesero/restaurant-session.component';
import { apiErrorMessage, PendingMutation } from '../../services/api-feedback';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TiqueteraService, Tiquetera, MovimientoTiquetera } from '../../services/tiquetera.service';

@Component({
  selector: 'app-tiquetera-consumo',
  templateUrl: './tiquetera-consumo.component.html',
  styleUrls: ['./tiquetera-consumo.component.scss'],
  standalone: true,
  imports: [RestaurantSessionComponent, CommonModule, IonicModule, ReactiveFormsModule, FormsModule]
})
export class TiqueteraConsumoComponent implements OnInit {
  tiquetera: Tiquetera | null = null;
  movimientos: MovimientoTiquetera[] = [];
  tiqueteraId: string = '';
  private mutation = new PendingMutation();
  loadingMovimientos = false;
  movimientosError = '';
  loading = true;
  formLoading = false;
  consumoForm: FormGroup;
  errorMessage = '';
  activeTab = 'info';
  consumoExitoso = false;

  constructor(
    private tiqueteraService: TiqueteraService,
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder
  ) {
    this.consumoForm = this.fb.group({
      monto: [null, [Validators.required, Validators.min(1)]],
      descripcion: ['Consumo en restaurante'],
      referencia: ['']
    });
  }

  ngOnInit() {
    this.tiqueteraId = this.route.snapshot.paramMap.get('id') || '';
    if (this.tiqueteraId) {
      this.loadTiquetera();
      this.loadMovimientos();
    } else {
      this.router.navigate(['/cajero']);
    }
  }

  loadTiquetera() {
    this.loading = true;
    this.errorMessage = '';
    this.tiqueteraService.getTiqueteraById(this.tiqueteraId).subscribe({
      next: value => { this.tiquetera = value; this.loading = false; },
      error: error => { this.errorMessage = apiErrorMessage(error); this.loading = false; }
    });
  }

  loadMovimientos() {
    this.loadingMovimientos = true;
    this.movimientosError = '';
    this.tiqueteraService.getMovimientos(this.tiqueteraId).subscribe({
      next: value => { this.movimientos = value; this.loadingMovimientos = false; },
      error: error => { this.movimientosError = apiErrorMessage(error); this.loadingMovimientos = false; }
    });
  }

  segmentChanged(event: any) {
    this.activeTab = event.detail.value;
    this.consumoExitoso = false;
  }

  procesarConsumo() {
    if (this.consumoForm.invalid || !this.tiquetera || this.formLoading) return;

    const monto = Number(this.consumoForm.value.monto);
    if (!Number.isSafeInteger(monto) || monto <= 0) {
      this.errorMessage = 'El monto debe ser un número positivo';
      return;
    }
    
    this.formLoading = true;
    const formData = { ...this.consumoForm.value, monto };
    
    // Verificar si hay saldo suficiente
    if (this.tiquetera.saldoDisponible < formData.monto) {
      this.errorMessage = 'Saldo insuficiente para realizar el consumo';
      this.formLoading = false;
      return;
    }
    
    this.errorMessage = '';
    this.consumoExitoso = false;
    this.tiqueteraService.registrarConsumo(this.tiqueteraId, formData, this.mutation.keyFor(formData)).subscribe({
      next: tiquetera => {
        this.tiquetera = tiquetera;
        this.mutation.reset();
        this.formLoading = false;
        this.consumoExitoso = true;
        this.consumoForm.reset({ monto: null, descripcion: 'Consumo en restaurante', referencia: '' });
        this.loadMovimientos();
      },
      error: error => { this.errorMessage = apiErrorMessage(error); this.formLoading = false; }
    });
  }

  volver() {
    this.router.navigate(['/cajero/buscar-tiquetera']);
  }

  nuevaBusqueda() {
    this.router.navigate(['/cajero/buscar-tiquetera']);
  }
}
