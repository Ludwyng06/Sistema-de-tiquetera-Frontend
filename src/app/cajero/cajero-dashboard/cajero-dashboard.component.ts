import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { OrdenService } from '../../services/orden.service';
import { PreciosComidaService } from '../../services/precios-comida.service';
import { ConfigPreciosComidasService, ConfigPreciosComidas } from '../../services/config-precios-comidas.service';
import { TiqueteraService } from '../../services/tiquetera.service';

@Component({
  selector: 'app-cajero-dashboard',
  templateUrl: './cajero-dashboard.component.html',
  styleUrls: ['./cajero-dashboard.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class CajeroDashboardComponent implements OnInit {
  currentUser: User | null = null;
  operacionesHoy = 0;
  ventasHoy = 0;
  loading = true;
  configPrecios: ConfigPreciosComidas | null = null;

  constructor(
    private authService: AuthService,
    private ordenService: OrdenService,
    private router: Router,
    private preciosComidaService: PreciosComidaService,
    private configPreciosComidasService: ConfigPreciosComidasService,
    private tiqueteraService: TiqueteraService
  ) { }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    this.configPreciosComidasService.getConfig().subscribe(config => {
      this.configPrecios = config;
      this.loadDashboardData();
    });
  }

  private calcularSubtotal(cliente: any): number {
    if (!this.configPrecios) return 0;
    let subtotal = 0;
    // Lógica para clientes con tiquetera
    if (cliente.cliente_id) {
      if (cliente.comidaBandeja && cliente.comidaSopa) {
        let contexto: any = { esTiquetera: false };
        if (cliente.tiquetera) {
          contexto = {
            esTiquetera: true,
            precioTiquetera: Number(cliente.tiquetera.price) || 0,
            ticketsAsignados: Number(cliente.tiquetera.saldoInicial) || Number(cliente.tiquetera.total_asignado) || 0
          };
        }
        const precios = this.preciosComidaService.getPrecios(this.configPrecios, contexto);
        subtotal += Number(precios.completo);
      } else if (cliente.comidaBandeja) {
        subtotal += Number(this.preciosComidaService.getPrecios(this.configPrecios, { esTiquetera: !!cliente.cliente_id, precioTiquetera: Number(cliente.tiquetera?.price), ticketsAsignados: Number(cliente.tiquetera?.saldoInicial) || Number(cliente.tiquetera?.total_asignado) })?.bandeja);
      } else if (cliente.comidaSopa) {
        subtotal += Number(this.preciosComidaService.getPrecios(this.configPrecios, { esTiquetera: !!cliente.cliente_id, precioTiquetera: Number(cliente.tiquetera?.price), ticketsAsignados: Number(cliente.tiquetera?.saldoInicial) || Number(cliente.tiquetera?.total_asignado) })?.sopa);
      }
      if (cliente.productosAdicionales) {
        cliente.productosAdicionales.forEach((item: any) => {
          subtotal += (Number(item.producto.precio) * item.cantidad);
        });
      }
      return subtotal;
    }
    // Lógica para clientes en efectivo
    if (cliente.comidaBandeja) {
      subtotal += Number(this.preciosComidaService.getPrecios(this.configPrecios, { esTiquetera: false })?.bandeja);
    }
    if (cliente.comidaSopa) {
      subtotal += Number(this.preciosComidaService.getPrecios(this.configPrecios, { esTiquetera: false })?.sopa);
    }
    if (cliente.productosAdicionales) {
      cliente.productosAdicionales.forEach((item: any) => {
        subtotal += (Number(item.producto.precio) * item.cantidad);
      });
    }
    return subtotal;
  }

  private getEstadoNombre(estado: any): string {
    if (!estado) return '';
    if (typeof estado === 'string') return estado;
    if (typeof estado === 'object' && 'nombre' in estado) return estado.nombre;
    return '';
  }

  async loadDashboardData() {
    this.loading = true;
    this.ordenService.getOrdenes().subscribe(async ordenes => {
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
      console.log('Órdenes del día:', ordenesHoy);
      // Cargar tiquetera activa para cada cliente con cliente_id
      await this.cargarTiqueterasClientes(ordenesHoy);
      let totalEfectivo = 0;
      ordenesHoy.forEach(orden => {
        if (orden.clientes) {
          orden.clientes.forEach(cliente => {
            if (!cliente.cliente_id && cliente.nombre_cliente_efectivo?.toUpperCase() === 'EFECTIVO') {
              totalEfectivo += this.calcularSubtotal(cliente);
            }
          });
        }
      });
      this.ventasHoy = totalEfectivo;
      this.operacionesHoy = ordenesHoy.length;
      this.loading = false;
    }, _err => {
      this.operacionesHoy = 0;
      this.ventasHoy = 0;
      this.loading = false;
    });
  }

  private async cargarTiqueterasClientes(ordenes: any[]) {
    const promesas: Promise<void>[] = [];
    for (const orden of ordenes) {
      if (orden.clientes) {
        for (const cliente of orden.clientes) {
          if (cliente.cliente_id) {
            const promesa = this.tiqueteraService.getTiqueterasByCliente(cliente.cliente_id).toPromise().then((tiqueteras: any[] | undefined) => {
              const activa = (tiqueteras || []).find((t: any) => t.estado === 'activa');
              cliente.tiquetera = activa || null;
            }).catch(() => { cliente.tiquetera = null; });
            promesas.push(promesa);
          }
        }
      }
    }
    await Promise.all(promesas);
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

  doRefresh(event: any) {
    this.loadDashboardData();
    setTimeout(() => {
      event.target.complete();
    }, 800);
  }
} 