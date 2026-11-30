import { CopCurrencyPipe } from '../../mesero/cop-currency.pipe';
import { apiErrorMessage } from '../../services/api-feedback';
import { RestaurantSessionComponent } from '../../mesero/restaurant-session.component';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { Orden } from 'src/app/interfaces/orden.interface';
import { OrdenesService } from 'src/app/services/ordenes.service';
import { addIcons } from 'ionicons';
import { eyeOutline, receiptOutline } from 'ionicons/icons';

@Component({
  selector: 'app-lista-ordenes',
  templateUrl: './lista-ordenes.page.html',
  styleUrls: ['./lista-ordenes.page.scss'],
  standalone: true,
  imports: [CopCurrencyPipe, RestaurantSessionComponent, IonicModule, CommonModule, FormsModule]
})
export class ListaOrdenesPage implements OnInit {

  private ordenesService = inject(OrdenesService);
  private router = inject(Router);

  ordenes: Orden[] = [];
  isLoading = true;
  errorMessage = '';

  constructor() {
    addIcons({ eyeOutline, receiptOutline });
  }

  ngOnInit() {
    this.cargarOrdenes();
  }

  ionViewWillEnter() {
    this.cargarOrdenes();
  }

  cargarOrdenes(event?: any) {
    this.errorMessage = '';
    if (!event) {
      this.isLoading = true;
    }
    this.ordenesService.getOrdenes().subscribe({
      next: (data) => {
        // Ordenar por fecha, las más recientes primero
        this.ordenes = data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        this.isLoading = false;
        if (event) {
          event.target.complete();
        }
      },
      error: (err) => {
        this.errorMessage = apiErrorMessage(err, 'No se pudieron cargar las órdenes. Intenta de nuevo.');
        console.error('❌ Error al cargar órdenes:', err);
        this.isLoading = false;
        if (event) {
          event.target.complete();
        }
        // Opcional: mostrar toast de error
      }
    });
  }

  verDetalle(ordenId: string) {
    this.router.navigate(['/cajero/orden-detalle', ordenId]);
  }

  volver() {
    this.router.navigate(['/cajero']);
  }

  // Mapeo de colores para los estados
  getColorForEstado(estadoNombre: string): string {
    if (!estadoNombre) return 'medium'; // Control para datos inesperados
    const nombre = estadoNombre.toLowerCase();
    if (nombre === 'abierta') return 'primary';
    if (nombre === 'cerrada') return 'dark';
    if (nombre === 'pagada') return 'success';
    if (nombre === 'servida') return 'tertiary';
    if (nombre === 'pendiente') return 'warning';
    if (nombre === 'cancelada') return 'danger';
    return 'medium'; // Color por defecto
  }
}
