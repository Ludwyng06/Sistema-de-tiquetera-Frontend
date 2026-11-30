import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { AuthService, User } from '../../services/auth.service';
import { MesaService, Mesa } from '../../services/mesa.service';
import { OrdenesService } from '../../services/ordenes.service';
import { Orden } from '../../interfaces/orden.interface';
import { apiErrorMessage } from '../../services/api-feedback';
import { finalize } from 'rxjs/operators';
import { addIcons } from 'ionicons';
import { logOutOutline, restaurantOutline, listOutline, addCircleOutline, personOutline, searchOutline, timeOutline, chevronDownCircleOutline } from 'ionicons/icons';

@Component({
  selector: 'app-mesero-dashboard',
  templateUrl: './mesero-dashboard.component.html',
  styleUrls: ['./mesero-dashboard.component.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule]
})
export class MeseroDashboardComponent implements OnInit {
  currentUser: User | null = null;
  mesasAsignadas = 0;
  mesasDisponibles = 0;
  totalMesas = 0;
  pedidosActivos = 0;
  loadingMesas = true;
  loadingPedidos = true;
  errorMessage = '';

  constructor(
    private authService: AuthService,
    private router: Router,
    private mesaService: MesaService,
    private ordenesService: OrdenesService
  ) {
    addIcons({ logOutOutline, restaurantOutline, listOutline, addCircleOutline, personOutline, searchOutline, timeOutline, chevronDownCircleOutline });
  }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.errorMessage = '';
    this.loadMesasData();
    this.loadPedidosActivos();
  }

  loadMesasData() {
    this.loadingMesas = true;
    if (this.currentUser) {
      // Cargar mesas asignadas al mesero (igual que en /mesero/mesas)
      this.mesaService.getMesasByMesero(this.currentUser.id).pipe(finalize(() => this.loadingMesas = false)).subscribe({
        next: (mesasAsignadas: Mesa[]) => {
          // Total de mesas asignadas al mesero
          this.totalMesas = mesasAsignadas.length;
          this.mesasAsignadas = mesasAsignadas.length;
          
          // Mesas disponibles para atender del mesero (igual lógica que /mesero/mesas)
          this.mesasDisponibles = mesasAsignadas.filter(mesa => 
            mesa.estado?.nombre === 'disponible'
          ).length;
          
          console.log(`Mesero ${this.currentUser!.nombre}:`, {
            totalMesas: this.totalMesas,
            mesasAsignadas: this.mesasAsignadas,
            mesasDisponibles: this.mesasDisponibles,
            mesas: mesasAsignadas.map(m => ({ numero: m.numero, estado: m.estado?.nombre }))
          });
        },
        error: (error) => {
          console.error('Error al cargar mesas:', error);
          this.errorMessage = apiErrorMessage(error, 'No se pudo cargar el resumen de mesas. Intenta de nuevo.');
          this.totalMesas = 0;
          this.mesasDisponibles = 0;
          this.mesasAsignadas = 0;
        }
      });
    } else {
      this.loadingMesas = false;
      this.totalMesas = 0;
      this.mesasDisponibles = 0;
      this.mesasAsignadas = 0;
    }
  }

  loadPedidosActivos() {
    this.loadingPedidos = true;
    // Cargar pedidos activos del mesero usando OrdenesService (igual que otros componentes)
    if (this.currentUser) {
      this.ordenesService.getOrdenes().pipe(finalize(() => this.loadingPedidos = false)).subscribe({
        next: (ordenes: Orden[]) => {
          // Filtrar órdenes del mesero actual que están abiertas
          this.pedidosActivos = ordenes.filter(orden => 
            orden.mesero?.id === this.currentUser!.id && 
            orden.estado?.nombre === 'abierta'
          ).length;
          console.log(`Órdenes abiertas del mesero ${this.currentUser!.nombre}:`, this.pedidosActivos);
        },
        error: (error) => {
          console.error('Error al cargar órdenes:', error);
          this.errorMessage = apiErrorMessage(error, 'No se pudo cargar el resumen de pedidos. Intenta de nuevo.');
          this.pedidosActivos = 0;
        }
      });
    } else {
      this.loadingPedidos = false;
      this.pedidosActivos = 0;
    }
  }

  doRefresh(event: any) {
    this.loadDashboardData();
    setTimeout(() => {
      event.target.complete();
    }, 800);
  }

  navigateTo(route: string) {
    this.router.navigate(['/mesero/' + route]);
  }

  async logout() {
    await this.authService.logout();
  }

  capitalizeName(nombre: string | undefined | null): string {
    if (!nombre || typeof nombre !== 'string') return '';
    return nombre.charAt(0).toUpperCase() + nombre.slice(1).toLowerCase();
  }
} 
