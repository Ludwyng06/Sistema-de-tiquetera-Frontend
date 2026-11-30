import { CopCurrencyPipe } from '../../mesero/cop-currency.pipe';
import { RestaurantSessionComponent } from '../../mesero/restaurant-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { OrdenesService } from '../../services/ordenes.service';
import { Orden } from '../../interfaces/orden.interface';
import { TiqueteraService, Tiquetera } from '../../services/tiquetera.service';
import { PreciosComidaService } from '../../services/precios-comida.service';
import { ConfigPreciosComidasService, ConfigPreciosComidas } from '../../services/config-precios-comidas.service';
import { addIcons } from 'ionicons';
import { arrowBack, calendarOutline, listOutline, cashOutline, timeOutline, restaurantOutline, personOutline, locationOutline, chevronDownCircleOutline, cafeOutline } from 'ionicons/icons';

interface DetalleTicketDia {
  fecha: string;
  fechaFormateada: string;
  totalTickets: number;
  totalGastado: number;
  ordenes: OrdenDetalle[];
}

interface OrdenDetalle {
  orden: Orden;
  ticketsUsados: number;
  clienteInfo: any;
}

@Component({
  selector: 'app-detalle-dia',
  templateUrl: './detalle-dia.component.html',
  styleUrls: ['./detalle-dia.component.scss'],
  standalone: true,
  imports: [CopCurrencyPipe, RestaurantSessionComponent, CommonModule, IonicModule]
})
export class DetalleDiaComponent implements OnInit {
  currentUser: User | null = null;
  loading = true;
  fecha: string = '';
  detallesDia: DetalleTicketDia | null = null;
  configPrecios: ConfigPreciosComidas | null = null;

  constructor(
    private authService: AuthService,
    private ordenesService: OrdenesService,
    private router: Router,
    private route: ActivatedRoute,
    private toastCtrl: ToastController,
    private tiqueteraService: TiqueteraService,
    private preciosComidaService: PreciosComidaService,
    private configPreciosComidasService: ConfigPreciosComidasService
  ) {
    addIcons({ 
      arrowBack, 
      calendarOutline, 
      listOutline,
      cashOutline, 
      timeOutline, 
      restaurantOutline,
      personOutline,
      locationOutline,
      chevronDownCircleOutline,
      cafeOutline
    });
  }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    this.fecha = this.route.snapshot.paramMap.get('fecha') || '';
    
    // Cargar configuración de precios primero
    this.configPreciosComidasService.getConfig().subscribe({
      next: (config) => {
        this.configPrecios = config;
        this.loadDetallesDia();
      },
      error: () => {
        console.error('Error cargando configuración de precios');
        this.loadDetallesDia(); // Continuar sin precios
      }
    });
  }

  async loadDetallesDia() {
    this.loading = true;
    if (!this.currentUser?.id || !this.fecha) {
      this.loading = false;
      return;
    }

    this.ordenesService.getOrdenes().subscribe({
      next: async (ordenes) => {
        // Filtrar órdenes del cliente en la fecha específica
        const ordenesDelDia = ordenes.filter(orden => {
          const fechaOrden = new Date(orden.created_at).toISOString().split('T')[0];
          return fechaOrden === this.fecha &&
                 orden.clientes?.some(cliente => cliente.cliente_id === this.currentUser!.id) &&
                 (orden.estado?.nombre === 'pagada' || orden.estado?.nombre === 'cerrada');
        });

        // Cargar tiqueteras para cada orden
        await this.cargarTiqueterasClientes(ordenesDelDia);
        this.procesarDetallesDia(ordenesDelDia);
        this.loading = false;
      },
      error: (error) => {
        console.error('Error al cargar detalles del día:', error);
        this.loading = false;
        this.mostrarToast('Error al cargar los detalles', 'danger');
      }
    });
  }

  private async cargarTiqueterasClientes(ordenes: Orden[]) {
    for (const orden of ordenes) {
      if (orden.clientes) {
        for (const cliente of orden.clientes) {
          if (cliente.cliente_id === this.currentUser?.id && cliente.cliente_id) {
            try {
              const tiqueteras = await this.tiqueteraService.getTiqueterasByCliente(cliente.cliente_id).toPromise();
              const activa = (tiqueteras || []).find((t: Tiquetera) => t.estado === 'activa');
              cliente.tiquetera = activa || undefined;
            } catch (error) {
              cliente.tiquetera = undefined;
            }
          }
        }
      }
    }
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
        subtotal += Number(this.preciosComidaService.getPrecios(this.configPrecios, { 
          esTiquetera: !!cliente.cliente_id, 
          precioTiquetera: Number(cliente.tiquetera?.price), 
          ticketsAsignados: Number(cliente.tiquetera?.saldoInicial) || Number(cliente.tiquetera?.total_asignado) 
        })?.bandeja);
      } else if (cliente.comidaSopa) {
        subtotal += Number(this.preciosComidaService.getPrecios(this.configPrecios, { 
          esTiquetera: !!cliente.cliente_id, 
          precioTiquetera: Number(cliente.tiquetera?.price), 
          ticketsAsignados: Number(cliente.tiquetera?.saldoInicial) || Number(cliente.tiquetera?.total_asignado) 
        })?.sopa);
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

  procesarDetallesDia(ordenes: Orden[]) {
    if (ordenes.length === 0) {
      this.detallesDia = null;
      return;
    }

    let totalTickets = 0;
    let totalGastado = 0;
    const ordenesDetalle: OrdenDetalle[] = [];

    ordenes.forEach(orden => {
      const clienteEnOrden = orden.clientes?.find(c => c.cliente_id === this.currentUser!.id);
      if (clienteEnOrden) {
        let ticketsUsados = 0;
        
        // Lógica correcta: 1 ticket por completo (bandeja + sopa) o por comida individual
        const tieneBandeja = !!clienteEnOrden.comidaBandeja;
        const tieneSopa = !!clienteEnOrden.comidaSopa;
        
        if (tieneBandeja && tieneSopa) {
          // Completo (bandeja + sopa) = 1 ticket
          ticketsUsados = 1;
        } else if (tieneBandeja || tieneSopa) {
          // Solo bandeja o solo sopa = 1 ticket
          ticketsUsados = 1;
        }

        totalTickets += ticketsUsados;
        totalGastado += this.calcularSubtotal(clienteEnOrden);

        ordenesDetalle.push({
          orden,
          ticketsUsados,
          clienteInfo: clienteEnOrden
        });
      }
    });

    // Formatear fecha para mostrar
    const fechaObj = new Date(this.fecha + 'T00:00:00');
    const fechaFormateada = fechaObj.toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    this.detallesDia = {
      fecha: this.fecha,
      fechaFormateada: this.capitalizarPrimeraLetra(fechaFormateada),
      totalTickets,
      totalGastado,
      ordenes: ordenesDetalle
    };
  }

  capitalizarPrimeraLetra(texto: string): string {
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  getComidaInfo(clienteInfo: any): string {
    const comidas = [];
    if (clienteInfo.comidaBandeja) {
      comidas.push(`Bandeja: ${clienteInfo.comidaBandeja.nombre || 'N/A'}`);
    }
    if (clienteInfo.comidaSopa) {
      comidas.push(`Sopa: ${clienteInfo.comidaSopa.nombre || 'N/A'}`);
    }
    return comidas.length > 0 ? comidas.join(', ') : 'Sin comidas registradas';
  }

  getProductosInfo(clienteInfo: any): string {
    if (!clienteInfo.productos || clienteInfo.productos.length === 0) {
      return 'Sin productos adicionales';
    }
    
    return clienteInfo.productos.map((p: any) => 
      `${p.producto?.nombre || 'Producto'} (${p.cantidad})`
    ).join(', ');
  }

  formatearHora(fecha: string | Date): string {
    const fechaObj = typeof fecha === 'string' ? new Date(fecha) : fecha;
    return fechaObj.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  async mostrarToast(mensaje: string, color: string = 'success') {
    const toast = await this.toastCtrl.create({
      message: mensaje,
      duration: 2000,
      color: color,
      position: 'top'
    });
    toast.present();
  }

  volver() {
    this.router.navigate(['/cliente/historial']);
  }

  doRefresh(event: any) {
    this.loadDetallesDia();
    setTimeout(() => {
      event.target.complete();
    }, 800);
  }

  trackByOrdenId(index: number, item: OrdenDetalle): any {
    return item.orden.id;
  }

  // Método auxiliar para asegurar que los valores sean números
  toNumber(value: any): number {
    return Number(value) || 0;
  }

  // Método auxiliar para calcular precio de producto
  calcularPrecioProducto(producto: any, cantidad: any): number {
    const precio = Number(producto?.precio) || 0;
    const cant = Number(cantidad) || 0;
    return precio * cant;
  }

  calcularSubtotalCliente(cliente: any): number {
    return this.calcularSubtotal(cliente);
  }
} 