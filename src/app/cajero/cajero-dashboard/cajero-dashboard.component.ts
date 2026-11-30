import { CopCurrencyPipe } from '../../mesero/cop-currency.pipe';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { OrdenService } from '../../services/orden.service';
import { PreciosComidaService } from '../../services/precios-comida.service';
import { ConfigPreciosComidasService, ConfigPreciosComidas } from '../../services/config-precios-comidas.service';
import { apiErrorMessage } from '../../services/api-feedback';
import { addIcons } from 'ionicons';
import { documentTextOutline, receiptOutline, searchOutline } from 'ionicons/icons';

@Component({
  selector: 'app-cajero-dashboard',
  templateUrl: './cajero-dashboard.component.html',
  styleUrls: ['./cajero-dashboard.component.scss'],
  standalone: true,
  imports: [CopCurrencyPipe, CommonModule, IonicModule]
})
export class CajeroDashboardComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  currentUser: User | null = null;
  operacionesHoy = 0;
  ventasHoy = 0;
  loading = true;
  errorMessage = '';
  configPrecios: ConfigPreciosComidas | null = null;

  constructor(
    private authService: AuthService,
    private ordenService: OrdenService,
    private router: Router,
    private preciosComidaService: PreciosComidaService,
    private configPreciosComidasService: ConfigPreciosComidasService
  ) { addIcons({ documentTextOutline, receiptOutline, searchOutline }); }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    void this.loadDashboardData();
  }

  private getEstadoNombre(estado: unknown): string {
    if (!estado) return '';
    if (typeof estado === 'string') return estado;
    if (typeof estado === 'object' && 'nombre' in estado) return String(estado.nombre);
    return '';
  }

  async loadDashboardData() {
    this.loading = true;
    this.errorMessage = '';
    try {
      if (!this.configPrecios) {
        this.configPrecios = await firstValueFrom(this.configPreciosComidasService.getConfig().pipe(takeUntilDestroyed(this.destroyRef)));
      }
      const ordenes = await firstValueFrom(this.ordenService.getOrdenes().pipe(takeUntilDestroyed(this.destroyRef)));
      const hoy = new Date();
      const getColombiaDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
      };
      const fechaSeleccionada = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
      const ordenesHoy = ordenes.filter(orden => {
        const fechaOrden = getColombiaDate(orden.created_at);
        const estadoNombre = this.getEstadoNombre(orden.estado);
        return fechaOrden.getDate() === fechaSeleccionada.getDate() &&
               fechaOrden.getMonth() === fechaSeleccionada.getMonth() &&
               fechaOrden.getFullYear() === fechaSeleccionada.getFullYear() &&
               (estadoNombre === 'pagada' || estadoNombre === 'cerrada');
      });
      let totalEfectivo = 0;
      ordenesHoy.forEach(orden => {
        if (orden.clientes) {
          orden.clientes.forEach(cliente => {
            if (cliente.cliente_id) {
              if (cliente.productosAdicionales) {
                cliente.productosAdicionales.forEach((item) => {
                  totalEfectivo += (Number(item.producto?.precio) || 0) * (Number(item.cantidad) || 0);
                });
              }
            } else {
              let principal = 0;
              if (cliente.comidaBandeja) {
                principal += Number(this.preciosComidaService.getPrecios(this.configPrecios!, { esTiquetera: false })?.bandeja);
              }
              if (cliente.comidaSopa) {
                principal += Number(this.preciosComidaService.getPrecios(this.configPrecios!, { esTiquetera: false })?.sopa);
              }
              let adicionales = 0;
              if (cliente.productosAdicionales) {
                cliente.productosAdicionales.forEach((item) => {
                  adicionales += (Number(item.producto?.precio) || 0) * (Number(item.cantidad) || 0);
                });
              }
              totalEfectivo += principal + adicionales;
            }
          });
        }
      });
      this.ventasHoy = totalEfectivo;
      this.operacionesHoy = ordenesHoy.length;
    } catch (error) {
      console.error('Error al cargar el dashboard:', error);
      this.errorMessage = apiErrorMessage(error, 'No se pudo cargar el resumen de caja. Intenta de nuevo.');
      this.operacionesHoy = 0;
      this.ventasHoy = 0;
    } finally {
      this.loading = false;
    }
  }

  navigateTo(route: string) {
    this.router.navigate(['/cajero/' + route]);
  }

  async logout() {
    await this.authService.logout();
  }

  capitalizeName(nombre: string | undefined | null): string {
    if (!nombre || typeof nombre !== 'string') return '';
    return nombre.charAt(0).toUpperCase() + nombre.slice(1).toLowerCase();
  }

  async doRefresh(event: { target: { complete: () => Promise<void> } }) {
    try {
      await this.loadDashboardData();
    } finally {
      await event.target.complete();
    }
  }
}
