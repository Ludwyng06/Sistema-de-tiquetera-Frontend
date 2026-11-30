import { RestaurantSessionComponent } from '../mesero/restaurant-session.component';
import { apiErrorMessage } from '../services/api-feedback';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { ActivatedRoute, Router } from '@angular/router';
import { TiqueteraService, Tiquetera, MovimientoTiquetera } from '../services/tiquetera.service';
import { AuthService, User } from '../services/auth.service';

@Component({
  selector: 'app-cliente-tiquetera-detalle',
  templateUrl: './cliente-tiquetera-detalle.component.html',
  styleUrls: ['./cliente-tiquetera-detalle.component.scss'],
  standalone: true,
  imports: [RestaurantSessionComponent, CommonModule, IonicModule]
})
export class ClienteTiqueteraDetalleComponent implements OnInit {
  currentUser: User | null = null;
  tiquetera: Tiquetera | null = null;
  movimientos: MovimientoTiquetera[] = [];
  tiqueteraId: string = '';
  loadingMovimientos = false;
  movimientosError = '';
  loading = true;
  errorMessage = '';

  constructor(
    private tiqueteraService: TiqueteraService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    this.tiqueteraId = this.route.snapshot.paramMap.get('id') || '';
    
    if (this.tiqueteraId) {
      this.loadTiquetera();

    } else {
      this.router.navigate(['/cliente']);
    }
  }

  loadTiquetera() {
    this.loading = true;
    this.errorMessage = '';
    this.tiqueteraService.getTiqueteraById(this.tiqueteraId).subscribe({
      next: value => {
        this.loading = false;
        if (!this.currentUser || value.cliente_id !== this.currentUser.id) {
          this.errorMessage = 'No tiene permiso para ver esta tiquetera';
          this.tiquetera = null;
          return;
        }
        this.tiquetera = value;
        this.loadMovimientos();
      },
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

  volver() {
    this.router.navigate(['/cliente']);
  }

  // Método auxiliar para asegurar que los valores sean números
  toNumber(value: any): number {
    return Number(value) || 0;
  }
}
