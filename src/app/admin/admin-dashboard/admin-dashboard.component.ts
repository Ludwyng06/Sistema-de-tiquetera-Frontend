import { AdminCopPipe } from '../admin-cop.pipe';
import { AdminSessionComponent } from '../admin-session.component';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ClienteOrden } from '../../interfaces/orden.interface';
import { CommonModule } from '@angular/common';
import { IonicModule, MenuController } from '@ionic/angular';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { MesaService, Mesa } from '../../services/mesa.service';
import { ProductoService } from '../../services/producto.service';
import { Orden } from '../../interfaces/orden.interface';
import { TiqueteraService, Tiquetera } from '../../services/tiquetera.service';
import { OrdenesService } from '../../services/ordenes.service';
import { addIcons } from 'ionicons';
import { settingsOutline, logOutOutline, cashOutline, restaurantOutline, fastFoodOutline, peopleOutline, ticketOutline, menuOutline } from 'ionicons/icons';
import { PreciosComidaService } from '../../services/precios-comida.service';
import { ConfigPreciosComidasService, ConfigPreciosComidas } from '../../services/config-precios-comidas.service';

interface DashboardMetrics {
  mesasOcupadas: number;
  mesasDisponibles: number;
  mesasTotal: number;
  ordenesAbiertas: number;
  productosMasVendidos: {nombre: string, cantidad: number}[];
  ventasHoy: number;
  tiqueterasActivas: number;
}

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss'],
  standalone: true,
  imports: [AdminCopPipe, AdminSessionComponent, CommonModule, IonicModule]
})
export class AdminDashboardComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  currentUser: User | null = null;
  metrics: DashboardMetrics = {
    mesasOcupadas: 0,
    mesasDisponibles: 0,
    mesasTotal: 0,
    ordenesAbiertas: 0,
    productosMasVendidos: [],
    ventasHoy: 0,
    tiqueterasActivas: 0
  };
  mesas: Mesa[] = [];
  ordenes: Orden[] = [];
  tiqueteras: Tiquetera[] = [];
  loading = true;

  // Propiedades agregadas para evitar errores de tipo
  totalMesas: number = 0;
  mesasOcupadas: number = 0;
  mesasDisponibles: number = 0;

  // Variables para el resumen visual
  ingresosTotales: number = 0;
  ingresosEfectivo: number = 0;
  ingresosTiqueteras: number = 0;
  porcentajeEfectivo: number = 0;
  porcentajeTiqueteras: number = 0;
  totalOrdenes: number = 0;
  promedioOrden: number = 0;
  clientesAtendidos: number = 0;
  fechaResumen: Date = new Date();
  configPrecios: ConfigPreciosComidas | null = null;

  constructor(
    private authService: AuthService,
    private router: Router,
    private mesaService: MesaService,
    private productoService: ProductoService,
    private tiqueteraService: TiqueteraService,
    private ordenesService: OrdenesService,
    private preciosComidaService: PreciosComidaService,
    private configPreciosComidasService: ConfigPreciosComidasService,
    private menuCtrl: MenuController
  ) { 
    addIcons({
      settingsOutline,
      logOutOutline,
      cashOutline,
      restaurantOutline,
      fastFoodOutline,
      peopleOutline,
      ticketOutline,
      menuOutline
    });
  }

  private getFechaLocal(fecha: string | Date): string {
    const date = new Date(fecha);
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    this.loadDashboardData();
    this.configPreciosComidasService.getConfig().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: config => {
        this.configPrecios = config;
        void this.cargarResumenDiario();
      },
      error: error => { console.error('Error al cargar precios:', error); }
    });
  }

  loadDashboardData() {
    this.loading = true;
    this.mesaService.getMesas().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: mesas => {
      this.mesas = mesas;
      this.totalMesas = this.mesas.length;
      this.mesasOcupadas = this.mesas.filter(m => m.estado?.nombre === 'ocupada').length;
      this.mesasDisponibles = this.mesas.filter(m => m.estado?.nombre === 'disponible').length;
      this.calculateMetrics();
      this.loading = false;
    }, error: error => {
      console.error('Error al cargar mesas:', error);
      this.loading = false;
    } });
    if (this.configPrecios) void this.cargarResumenDiario();
    void this.cargarProductosMasVendidos();
  }

  async cargarProductosMasVendidos() {
    try {
      const data = await firstValueFrom(this.ordenesService.getTopProductosVendidos(3).pipe(takeUntilDestroyed(this.destroyRef)));
      const productos = await firstValueFrom(this.productoService.getProductos().pipe(takeUntilDestroyed(this.destroyRef)));
      this.metrics.productosMasVendidos = data.map((item: { producto_id: string; total_vendidos: string | number }) => {
        const prod = productos.find(p => p.id === item.producto_id);
        return { nombre: prod?.nombre || 'Desconocido', cantidad: Number(item.total_vendidos) || 0 };
      });
    } catch (error) {
      console.error('Error al cargar productos vendidos:', error);
    }
  }

  calculateMetrics() {
    // Métricas de mesas
    this.metrics.mesasTotal = this.mesas.length;
    this.metrics.mesasOcupadas = this.mesas.filter(m => m.estado?.nombre === 'ocupada').length;
    this.metrics.mesasDisponibles = this.mesas.filter(m => m.estado?.nombre === 'disponible').length;
    
    // Órdenes abiertas
    this.metrics.ordenesAbiertas = this.ordenes.filter(o => o.estado?.nombre === 'abierta').length;
    
    // Tiqueteras activas
    this.metrics.tiqueterasActivas = this.tiqueteras.filter(t => t.estado === 'activa').length;
    
    // Ventas del día (calculadas con las ordenes del servidor)
    this.metrics.ventasHoy = this.ordenes
      .filter(o => o.estado?.nombre === 'pagada' || o.estado?.nombre === 'cerrada')
      .reduce((sum, orden) => sum + (Number(orden.total) || 0), 0);
  }

  async navigateToSection(route: string) {
    await this.menuCtrl.close('admin-menu');
    this.router.navigate(['/admin/' + route]);
  }

  async irAGestionComidas() {
    await this.menuCtrl.close('admin-menu');
    this.router.navigate(['/admin/comidas']);
  }

  async logout() {
    await this.menuCtrl.close('admin-menu');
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

  async cargarTiqueterasClientes(ordenes: Orden[]) {
    const promesas: Promise<void>[] = [];
    for (const orden of ordenes) {
      if (orden.clientes) {
        for (const cliente of orden.clientes) {
          if (cliente.cliente_id) {
            // Buscar tiquetera activa y asignarla al cliente
            const promesa = firstValueFrom(this.tiqueteraService.getTiqueterasByCliente(cliente.cliente_id)).then(tiqueteras => {
              const activa = (tiqueteras || []).find((t: Tiquetera) => t.estado === 'activa');
              cliente.tiquetera = activa || null;
            }).catch(() => { cliente.tiquetera = null; });
            promesas.push(promesa);
          }
        }
      }
    }
    await Promise.all(promesas);
  }

  async cargarResumenDiario() {
    if (!this.configPrecios) return;
    try {
      const ordenes = await firstValueFrom(this.ordenesService.getOrdenes().pipe(takeUntilDestroyed(this.destroyRef)));
      const hoy = new Date();
      const esHoy = (fecha: Date | string) => {
        const d = new Date(fecha);
        return d.getFullYear() === hoy.getFullYear() &&
               d.getMonth() === hoy.getMonth() &&
               d.getDate() === hoy.getDate();
      };
      // Filtrar órdenes del día y solo cerradas/pagadas
      const ordenesHoy = ordenes.filter(o => {
        const estado = typeof o.estado === 'string' ? o.estado : o.estado?.nombre;
        return (estado === 'pagada' || estado === 'cerrada') && esHoy(o.created_at);
      });
      // Log para depuración
      console.log('ORDENES HOY (ADMIN):', ordenesHoy);
      ordenesHoy.forEach(o => console.log('CLIENTES EN ORDEN (ADMIN):', o.clientes));
      // Enriquecer clientes con tiquetera activa igual que en reporte diario
      await this.cargarTiqueterasClientes(ordenesHoy);
      let ingresosEfectivo = 0;
      let ingresosTiqueteras = 0;
      let totalOrdenes = 0;
      let totalIngresos = 0;
      let sumaTotalOrdenes = 0;
      let totalClientes = 0;
      // === PRIMERO: sumar ventas de tiqueteras creadas en el día ===
      const fechaFormateada = this.getFechaLocal(hoy);
      let totalVentas = 0;
      const tiqueterasCreadas = await firstValueFrom(this.tiqueteraService.getTiqueterasPorFecha(fechaFormateada));
      if (tiqueterasCreadas && tiqueterasCreadas.length > 0) {
        tiqueterasCreadas.forEach(tiquetera => {
          const precio = Number(tiquetera.price) || 0;
          totalVentas += precio;
          console.log(`💰 Tiquetera creada: ${tiquetera.cliente?.nombre} - $${precio.toLocaleString()}`);
        });
        console.log(`🎫 Total ventas de tiqueteras creadas: $${totalVentas.toLocaleString()}`);
      } else {
        console.log('❌ No se encontraron tiqueteras creadas en esta fecha');
      }
      ingresosTiqueteras = totalVentas;
      // Valorar las órdenes y sumar solo los cobros adicionales en efectivo.
      ordenesHoy.forEach((orden) => {
        totalOrdenes++;
        if (orden.clientes && Array.isArray(orden.clientes)) {
          orden.clientes.forEach((cliente: ClienteOrden) => {
            let principal = 0;
            let adicionales = 0;
            if (cliente.cliente_id) {
              if (cliente.comidaBandeja || cliente.comidaSopa) {
                let contexto: { esTiquetera: boolean; precioTiquetera?: number; ticketsAsignados?: number } = { esTiquetera: false };
                if (cliente.tiquetera) {
                  contexto = {
                    esTiquetera: true,
                    precioTiquetera: Number(cliente.tiquetera.price) || 0,
                    ticketsAsignados: Number(cliente.tiquetera.saldoInicial) || Number(cliente.tiquetera.total_asignado) || 0
                  };
                }
                const precios = this.preciosComidaService.getPrecios(this.configPrecios!, contexto);
                principal += Number(precios.completo);
              }
              if (cliente.productosAdicionales) {
                cliente.productosAdicionales.forEach((item) => {
                  adicionales += ((Number(item.producto?.precio) || 0) * (Number(item.cantidad) || 0));
                });
              }
              // El principal ya fue cobrado al vender la tiquetera.
              ingresosEfectivo += adicionales;
            } else {
              if (cliente.comidaBandeja) {
                principal += Number(this.preciosComidaService.getPrecios(this.configPrecios!, { esTiquetera: false })?.bandeja);
              }
              if (cliente.comidaSopa) {
                principal += Number(this.preciosComidaService.getPrecios(this.configPrecios!, { esTiquetera: false })?.sopa);
              }
              if (cliente.productosAdicionales) {
                cliente.productosAdicionales.forEach((item) => {
                  adicionales += ((Number(item.producto?.precio) || 0) * (Number(item.cantidad) || 0));
                });
              }
              ingresosEfectivo += principal + adicionales;
            }
            sumaTotalOrdenes += principal + adicionales;
          });
          totalClientes += orden.clientes.length;
        }
      });
      totalIngresos = ingresosEfectivo + ingresosTiqueteras;
      this.ingresosEfectivo = ingresosEfectivo;
      this.ingresosTiqueteras = ingresosTiqueteras;
      this.ingresosTotales = totalIngresos;
      this.totalOrdenes = totalOrdenes;
      this.promedioOrden = totalOrdenes > 0 ? Math.round(sumaTotalOrdenes / totalOrdenes) : 0;
      this.clientesAtendidos = totalClientes;
      this.porcentajeEfectivo = totalIngresos > 0 ? Math.round(ingresosEfectivo * 100 / totalIngresos) : 0;
      this.porcentajeTiqueteras = totalIngresos > 0 ? 100 - this.porcentajeEfectivo : 0;
      this.fechaResumen = hoy;
    } catch (error) {
      console.error('Error al cargar resumen diario:', error);
    }
  }

  async openMenu() {
    try {
      console.log('Dashboard: Intentando toggle del menú...');
      const result = await this.menuCtrl.toggle('admin-menu');
      console.log('Dashboard: Resultado toggle:', result);
      
      // Si toggle no funciona, intentar con el método isOpen y open
      if (!result) {
        console.log('Dashboard: Toggle falló, intentando método alternativo...');
        const isOpen = await this.menuCtrl.isOpen('admin-menu');
        console.log('Dashboard: ¿Menú abierto?', isOpen);
        
        if (!isOpen) {
          // Forzar la apertura usando el elemento DOM directamente
          const menu = document.querySelector('ion-menu[menuId="admin-menu"]');
          if (menu) {
            console.log('Dashboard: Encontré el elemento del menú, abriendo...');
            void (menu as HTMLIonMenuElement).open();
          }
        }
      }
    } catch (error) {
      console.error('Dashboard: Error:', error);
    }
  }
} 