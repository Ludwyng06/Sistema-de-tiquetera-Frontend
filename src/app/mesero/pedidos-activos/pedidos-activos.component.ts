import { CopCurrencyPipe } from '../cop-currency.pipe';
import { apiErrorMessage } from '../../services/api-feedback';
import { RestaurantSessionComponent } from '../restaurant-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { OrdenesService } from '../../services/ordenes.service';
import { AuthService, User } from '../../services/auth.service';
import { Orden } from '../../interfaces/orden.interface';
import { addIcons } from 'ionicons';
import { arrowBack, receiptOutline, eyeOutline, timeOutline, calendarOutline, cashOutline, peopleOutline, listOutline, chevronDownCircleOutline } from 'ionicons/icons';

@Component({
  selector: 'app-pedidos-activos',
  templateUrl: './pedidos-activos.component.html',
  styleUrls: ['./pedidos-activos.component.scss'],
  standalone: true,
  imports: [CopCurrencyPipe, RestaurantSessionComponent, CommonModule, IonicModule]
})
export class PedidosActivosComponent implements OnInit {
  ordenes: Orden[] = [];
  isLoading = true;
  errorMessage = '';
  currentUser: User | null = null;

  constructor(
    private router: Router,
    private ordenesService: OrdenesService,
    private authService: AuthService
  ) {
    addIcons({ arrowBack, receiptOutline, eyeOutline, timeOutline, calendarOutline, cashOutline, peopleOutline, listOutline, chevronDownCircleOutline });
  }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    this.cargarOrdenes();
  }

  ionViewWillEnter() {
    this.currentUser = this.authService.getCurrentUser();
    this.cargarOrdenes();
  }

  cargarOrdenes() {
    this.errorMessage = '';
    this.isLoading = true;
    if (this.currentUser) {
      this.ordenesService.getOrdenes().subscribe({
        next: (data) => {
          // Filtrar órdenes del mesero actual que están abiertas
          this.ordenes = data
            .filter(orden => 
              orden.mesero?.id === this.currentUser!.id && 
              orden.estado?.nombre === 'abierta'
            )
            .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
          
          this.isLoading = false;
          console.log(`Órdenes activas del mesero ${this.currentUser!.nombre}:`, this.ordenes.length);
        },
        error: (err) => {
          this.errorMessage = apiErrorMessage(err, 'No se pudieron cargar las órdenes. Intenta de nuevo.');
          console.error('Error al cargar órdenes:', err);
          this.isLoading = false;
        }
      });
    } else {
      this.isLoading = false;
    }
  }

  verDetalle(ordenId: string) {
    this.router.navigate(['/mesero/pedido-detalle', ordenId]);
  }

  volver() {
    this.router.navigate(['/mesero']);
  }

  doRefresh(event: any) {
    this.cargarOrdenes();
    setTimeout(() => {
      event.target.complete();
    }, 800);
  }
} 
