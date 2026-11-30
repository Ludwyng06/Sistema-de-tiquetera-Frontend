import { CopCurrencyPipe } from '../../mesero/cop-currency.pipe';
import { RestaurantSessionComponent } from '../../mesero/restaurant-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, ToastController } from '@ionic/angular';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { OrdenesService } from '../../services/ordenes.service';
import { Orden } from '../../interfaces/orden.interface';
import { TiqueteraService, Tiquetera } from '../../services/tiquetera.service';
import { PreciosComidaService } from '../../services/precios-comida.service';
import { ConfigPreciosComidasService, ConfigPreciosComidas } from '../../services/config-precios-comidas.service';
import { addIcons } from 'ionicons';
import { arrowBack, calendarOutline, listOutline, cashOutline, timeOutline, restaurantOutline, chevronDownCircleOutline, chevronBack, chevronForward } from 'ionicons/icons';

interface TicketDia {
  fecha: string;
  tickets: number;
  total: number;
  ordenes: Orden[];
}

interface CalendarDay {
  date: Date;
  hasTickets: boolean;
  ticketsCount: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

@Component({
  selector: 'app-historial-tickets',
  templateUrl: './historial-tickets.component.html',
  styleUrls: ['./historial-tickets.component.scss'],
  standalone: true,
  imports: [CopCurrencyPipe, RestaurantSessionComponent, CommonModule, IonicModule, FormsModule]
})
export class HistorialTicketsComponent implements OnInit {
  currentUser: User | null = null;
  loading = true;
  ordenes: Orden[] = [];
  ticketsPorDia: { [key: string]: TicketDia } = {};
  
  // Calendar variables
  currentDate = new Date();
  calendarDays: CalendarDay[] = [];
  monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  // Stats
  totalTicketsUsados = 0;
  totalGastado = 0;
  ticketsEsteMes = 0;
  configPrecios: ConfigPreciosComidas | null = null;
  tiqueteraActiva: any = null;
  movimientosTiquetera: any[] = [];
  tiqueteras: any[] = [];
  tiqueterasEnEspera: any[] = [];

  constructor(
    private authService: AuthService,
    private ordenesService: OrdenesService,
    private router: Router,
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
      chevronDownCircleOutline,
      chevronBack,
      chevronForward
    });
  }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    
    // Cargar configuración de precios primero
    this.configPreciosComidasService.getConfig().subscribe({
      next: (config) => {
        this.configPrecios = config;
        this.loadHistorialTickets();
      },
      error: () => {
        console.error('Error cargando configuración de precios');
        this.loadHistorialTickets(); // Continuar sin precios
      }
    });
    
    this.generateCalendar();
  }

  async loadHistorialTickets() {
    this.loading = true;
    if (!this.currentUser?.id) {
      this.loading = false;
      return;
    }

    this.ordenesService.getOrdenes().subscribe({
      next: async (ordenes) => {
        // Filtrar órdenes del cliente actual que fueron pagadas con tiquetera
        this.ordenes = ordenes.filter(orden => 
          orden.clientes?.some(cliente => cliente.cliente_id === this.currentUser!.id) &&
          (orden.estado?.nombre === 'pagada' || orden.estado?.nombre === 'cerrada')
        );

        // Cargar tiqueteras para cada orden
        await this.cargarTiqueterasClientes(this.ordenes);
        // Cargar tiquetera activa del usuario para obtener datos reales
        await this.cargarTiqueteraUsuario();
        // --- FILTRAR SOLO ÓRDENES DE LA TIQUETERA ACTIVA ---
        if (this.tiqueteraActiva) {
          this.ordenes = this.ordenes.filter(orden =>
            orden.clientes?.some(cliente => cliente.cliente_id === this.currentUser!.id && cliente.tiquetera && cliente.tiquetera.id === this.tiqueteraActiva.id)
          );
        }
        this.procesarDatosTickets();
        this.calcularEstadisticas();
        this.generateCalendar();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error al cargar historial:', error);
        this.loading = false;
        this.mostrarToast('Error al cargar el historial', 'danger');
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

  private async cargarTiqueteraUsuario() {
    if (!this.currentUser?.id) return;
    try {
      const tiqueteras = await this.tiqueteraService.getTiqueterasByCliente(this.currentUser.id).toPromise();
      this.tiqueteras = tiqueteras || [];
      this.tiqueteraActiva = this.tiqueteras.find((t: any) => t.estado === 'activa' && t.saldoDisponible > 0) || null;
      this.tiqueterasEnEspera = this.tiqueteras.filter((t: any) => t.id !== this.tiqueteraActiva?.id);

      if (this.tiqueteraActiva) {
        this.movimientosTiquetera = await this.tiqueteraService.getMovimientos(this.tiqueteraActiva.id).toPromise() || [];
      }
    } catch (error) {
      console.error('Error crítico al cargar datos de la tiquetera:', error);
      this.mostrarToast('No se pudieron cargar los datos de la tiquetera. Intenta de nuevo.', 'danger');
      this.tiqueteraActiva = null;
      this.movimientosTiquetera = [];
      this.tiqueteras = [];
      this.tiqueterasEnEspera = [];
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

  procesarDatosTickets() {
    this.ticketsPorDia = {};
    let ticketsContados = 0;
    const maxTickets = this.tiqueteraActiva ? Number(this.tiqueteraActiva.usados) || 0 : 999;
    
    console.log('=== DEBUG PROCESAR DATOS TICKETS ===');
    console.log('Max tickets permitidos:', maxTickets);
    
    // Ordenar órdenes por fecha (más recientes primero) para procesar correctamente
    const ordenesOrdenadas = [...this.ordenes].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    
    console.log('Órdenes ordenadas:', ordenesOrdenadas.map(o => ({
      fecha: o.created_at,
      mesa: o.mesa?.numero
    })));
    
    ordenesOrdenadas.forEach(orden => {
      if (ticketsContados >= maxTickets) return;
      const fecha = new Date(orden.created_at).toISOString().split('T')[0];
      if (!this.ticketsPorDia[fecha]) {
        this.ticketsPorDia[fecha] = {
          fecha,
          tickets: 0,
          total: 0,
          ordenes: []
        };
      }
      // Contar tickets del cliente en esta orden SOLO si usó la tiquetera activa
      const clienteEnOrden = orden.clientes?.find(c => c.cliente_id === this.currentUser!.id && c.tiquetera && c.tiquetera.id === this.tiqueteraActiva?.id);
      if (clienteEnOrden && ticketsContados < maxTickets) {
        const ticketsUsados = 1;
        const subtotal = this.calcularSubtotal(clienteEnOrden);
        this.ticketsPorDia[fecha].tickets += ticketsUsados;
        this.ticketsPorDia[fecha].total += subtotal;
        this.ticketsPorDia[fecha].ordenes.push(orden);
        ticketsContados++;
        
        console.log(`Procesando orden ${ticketsContados}:`, {
          fecha: orden.created_at,
          mesa: orden.mesa?.numero,
          subtotal: subtotal,
          totalAcumulado: Object.values(this.ticketsPorDia).reduce((sum, dia) => sum + dia.total, 0)
        });
      }
    });
    
    console.log('Tickets por día finales:', this.ticketsPorDia);
  }

  calcularEstadisticas() {
    // Usar datos reales de la tiquetera para total de tickets usados (esto es correcto)
    if (this.tiqueteraActiva) {
      this.totalTicketsUsados = Number(this.tiqueteraActiva.usados) || 0;
    } else {
      // Fallback al cálculo manual si no hay tiquetera
      this.totalTicketsUsados = 0;
      Object.values(this.ticketsPorDia).forEach(dia => {
        this.totalTicketsUsados += dia.tickets;
      });
    }
    
    // Calcular tickets del mes que se está visualizando en el calendario
    const mesVisualizando = this.currentDate.getMonth();
    const añoVisualizando = this.currentDate.getFullYear();
    
    // Usar siempre el cálculo basado en las órdenes reales del mes visualizado
    this.ticketsEsteMes = 0;
    Object.values(this.ticketsPorDia).forEach(dia => {
      const fechaDia = new Date(dia.fecha);
      if (fechaDia.getMonth() === mesVisualizando && fechaDia.getFullYear() === añoVisualizando) {
        this.ticketsEsteMes += dia.tickets;
      }
    });
    
    // Calcular total gastado (este sí debe usar los datos de órdenes para el cliente)
    this.totalGastado = 0;
    Object.values(this.ticketsPorDia).forEach(dia => {
      this.totalGastado += Number(dia.total);
    });
    
    // DEBUG: Mostrar información detallada
    console.log('=== DEBUG CÁLCULO TOTAL GASTADO ===');
    console.log('Tickets por día:', this.ticketsPorDia);
    console.log('Total gastado calculado:', this.totalGastado);
    
    // DEBUG: Verificar órdenes recientes vs total
    const ordenesRecientes = this.getOrdenesRecientes();
    let totalManual = 0;
    console.log('=== VERIFICACIÓN ÓRDENES RECIENTES ===');
    ordenesRecientes.forEach((orden, index) => {
      const subtotal = this.calcularSubtotalOrden(orden);
      totalManual += subtotal;
      console.log(`Orden ${index + 1}:`, {
        fecha: orden.created_at,
        mesa: orden.mesa?.numero,
        subtotal: subtotal
      });
    });
    console.log('Total manual (órdenes recientes):', totalManual);
    console.log('Diferencia:', totalManual - this.totalGastado);
  }

  generateCalendar() {
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    
    // Primer día del mes
    const firstDay = new Date(year, month, 1);
    // Último día del mes
    const lastDay = new Date(year, month + 1, 0);
    
    // Días del calendario (incluyendo días de meses anteriores/siguientes)
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    this.calendarDays = [];
    const today = new Date();
    
    for (let i = 0; i < 42; i++) { // 6 semanas * 7 días
      const currentDay = new Date(startDate);
      currentDay.setDate(startDate.getDate() + i);
      
      const dateKey = currentDay.toISOString().split('T')[0];
      const ticketData = this.ticketsPorDia[dateKey];
      
      this.calendarDays.push({
        date: new Date(currentDay),
        hasTickets: !!ticketData && ticketData.tickets > 0,
        ticketsCount: ticketData?.tickets || 0,
        isCurrentMonth: currentDay.getMonth() === month,
        isToday: currentDay.toDateString() === today.toDateString()
      });
    }
  }

  previousMonth() {
    this.currentDate.setMonth(this.currentDate.getMonth() - 1);
    this.generateCalendar();
    this.calcularEstadisticas(); // Recalcular estadísticas para el nuevo mes
  }

  nextMonth() {
    this.currentDate.setMonth(this.currentDate.getMonth() + 1);
    this.generateCalendar();
    this.calcularEstadisticas(); // Recalcular estadísticas para el nuevo mes
  }

  onDayClick(day: CalendarDay) {
    if (day.hasTickets) {
      const dateKey = day.date.toISOString().split('T')[0];
      this.router.navigate(['/cliente/detalle-dia', dateKey]);
    }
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
    this.router.navigate(['/cliente']);
  }

  doRefresh(event: any) {
    this.loadHistorialTickets();
    setTimeout(() => {
      event.target.complete();
    }, 800);
  }

  // Método auxiliar para asegurar que los valores sean números
  toNumber(value: any): number {
    return Number(value) || 0;
  }

  calcularSubtotalOrden(orden: Orden): number {
    const clienteEnOrden = orden.clientes?.find(c => c.cliente_id === this.currentUser!.id);
    if (clienteEnOrden) {
      return this.calcularSubtotal(clienteEnOrden);
    }
    return 0;
  }

  getOrdenesRecientes(): Orden[] {
    const maxTickets = this.tiqueteraActiva ? Number(this.tiqueteraActiva.usados) || 0 : 5;
    const ordenesOrdenadas = [...this.ordenes].sort((a, b) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    const ordenesRecientes = [];
    let ticketsContados = 0;
    for (const orden of ordenesOrdenadas) {
      if (ticketsContados >= maxTickets) break;
      // SOLO considerar órdenes donde el cliente usó la tiquetera activa
      const clienteEnOrden = orden.clientes?.find(c => c.cliente_id === this.currentUser!.id && c.tiquetera && c.tiquetera.id === this.tiqueteraActiva?.id);
      if (clienteEnOrden && ticketsContados < maxTickets) {
        ordenesRecientes.push(orden);
        ticketsContados++;
      }
    }
    return ordenesRecientes;
  }
} 