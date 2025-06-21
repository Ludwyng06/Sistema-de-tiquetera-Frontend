import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, MenuController } from '@ionic/angular';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { MesaService, Mesa } from '../../services/mesa.service';
import { ProductoService, Producto } from '../../services/producto.service';
import { OrdenService, Orden, OrdenItem } from '../../services/orden.service';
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
  imports: [CommonModule, IonicModule]
})
export class AdminDashboardComponent implements OnInit {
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
    private ordenService: OrdenService,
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

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    this.loadDashboardData();
    this.configPreciosComidasService.getConfig().subscribe(config => {
      this.configPrecios = config;
      this.cargarResumenDiario();
    });
  }

  loadDashboardData() {
    this.loading = true;
    this.mesaService.getMesas().subscribe(mesas => {
      this.mesas = mesas;
      this.totalMesas = this.mesas.length;
      this.mesasOcupadas = this.mesas.filter(m => m.estado?.nombre === 'ocupada').length;
      this.mesasDisponibles = this.mesas.filter(m => m.estado?.nombre === 'disponible').length;
      this.calculateMetrics();
      this.loading = false;
    });
    this.cargarProductosMasVendidos();
    // Si tienes más datos a recargar, agrégalos aquí
  }

  cargarProductosMasVendidos() {
    this.ordenesService.getTopProductosVendidos(3).subscribe(async (data) => {
      const productos = (await this.productoService.getProductos().toPromise()) || [];
      this.metrics.productosMasVendidos = data.map((item: any, idx: number) => {
        const prod = productos.find((p: any) => p.id === item.producto_id);
        return {
          nombre: prod ? prod.nombre : 'Desconocido',
          cantidad: Number(item.total_vendidos)
        };
      });
    });
  }

  calculateMetrics() {
    // Métricas de mesas
    this.metrics.mesasTotal = this.mesas.length;
    this.metrics.mesasOcupadas = this.mesas.filter(m => m.estado?.nombre === 'ocupada').length;
    this.metrics.mesasDisponibles = this.mesas.filter(m => m.estado?.nombre === 'disponible').length;
    
    // Órdenes abiertas
    this.metrics.ordenesAbiertas = this.ordenes.filter(o => o.estado === 'abierta').length;
    
    // Tiqueteras activas
    this.metrics.tiqueterasActivas = this.tiqueteras.filter(t => t.estado === 'activa').length;
    
    // Ventas del día (simulado)
    this.metrics.ventasHoy = this.ordenes
      .filter(o => o.estado === 'pagada' || o.estado === 'cerrada')
      .reduce((sum, orden) => sum + orden.total, 0);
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

  async cargarTiqueterasClientes(ordenes: any[]) {
    const promesas: Promise<void>[] = [];
    for (const orden of ordenes) {
      if (orden.clientes) {
        for (const cliente of orden.clientes) {
          if (cliente.cliente_id) {
            // Buscar tiquetera activa y asignarla al cliente
            const promesa = this.tiqueteraService.getTiqueterasByCliente(cliente.cliente_id).toPromise().then(tiqueteras => {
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

  cargarResumenDiario() {
    if (!this.configPrecios) return;
    this.ordenesService.getOrdenes().subscribe(async (ordenes) => {
      const hoy = new Date();
      const esHoy = (fecha: any) => {
        const d = new Date(fecha);
        return d.getFullYear() === hoy.getFullYear() &&
               d.getMonth() === hoy.getMonth() &&
               d.getDate() === hoy.getDate();
      };
      // Filtrar órdenes del día y solo cerradas/pagadas
      const ordenesHoy = ordenes.filter(o => {
        const estado = typeof o.estado === 'string' ? o.estado : o.estado?.nombre;
        return (estado === 'pagada' || estado === 'cerrada') && esHoy(o.created_at || o.fecha);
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
      ordenesHoy.forEach((orden: any) => {
        totalOrdenes++;
        if (orden.clientes && Array.isArray(orden.clientes)) {
          orden.clientes.forEach((cliente: any) => {
            // Calcular subtotal igual que en reporte diario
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
                const precios = this.preciosComidaService.getPrecios(this.configPrecios!, contexto);
                subtotal += Number(precios.completo);
              } else if (cliente.comidaBandeja) {
                subtotal += Number(this.preciosComidaService.getPrecios(this.configPrecios!, { esTiquetera: !!cliente.cliente_id, precioTiquetera: Number(cliente.tiquetera?.price), ticketsAsignados: Number(cliente.tiquetera?.saldoInicial) || Number(cliente.tiquetera?.total_asignado) })?.bandeja);
              } else if (cliente.comidaSopa) {
                subtotal += Number(this.preciosComidaService.getPrecios(this.configPrecios!, { esTiquetera: !!cliente.cliente_id, precioTiquetera: Number(cliente.tiquetera?.price), ticketsAsignados: Number(cliente.tiquetera?.saldoInicial) || Number(cliente.tiquetera?.total_asignado) })?.sopa);
              }
              if (cliente.productosAdicionales) {
                cliente.productosAdicionales.forEach((item: any) => {
                  subtotal += (Number(item.producto.precio) * item.cantidad);
                });
              }
              ingresosTiqueteras += subtotal;
            } else {
              // Lógica para clientes en efectivo
              if (cliente.comidaBandeja) {
                subtotal += Number(this.preciosComidaService.getPrecios(this.configPrecios!, { esTiquetera: false })?.bandeja);
              }
              if (cliente.comidaSopa) {
                subtotal += Number(this.preciosComidaService.getPrecios(this.configPrecios!, { esTiquetera: false })?.sopa);
              }
              if (cliente.productosAdicionales) {
                cliente.productosAdicionales.forEach((item: any) => {
                  subtotal += (Number(item.producto.precio) * item.cantidad);
                });
              }
              ingresosEfectivo += subtotal;
            }
            sumaTotalOrdenes += subtotal;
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
    });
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
            (menu as any).open();
          }
        }
      }
    } catch (error) {
      console.error('Dashboard: Error:', error);
    }
  }
} 