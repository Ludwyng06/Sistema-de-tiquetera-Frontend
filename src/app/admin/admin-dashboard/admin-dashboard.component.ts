import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { MesaService, Mesa } from '../../services/mesa.service';
import { ProductoService, Producto } from '../../services/producto.service';
import { OrdenService, Orden, OrdenItem } from '../../services/orden.service';
import { TiqueteraService, Tiquetera } from '../../services/tiquetera.service';
import { OrdenesService } from '../../services/ordenes.service';
import { addIcons } from 'ionicons';
import { settingsOutline, logOutOutline, cashOutline, restaurantOutline, fastFoodOutline, peopleOutline, ticketOutline } from 'ionicons/icons';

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

  constructor(
    private authService: AuthService,
    private router: Router,
    private mesaService: MesaService,
    private productoService: ProductoService,
    private ordenService: OrdenService,
    private tiqueteraService: TiqueteraService,
    private ordenesService: OrdenesService
  ) { 
    addIcons({
      settingsOutline,
      logOutOutline,
      cashOutline,
      restaurantOutline,
      fastFoodOutline,
      peopleOutline,
      ticketOutline
    });
  }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    this.loadDashboardData();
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

  async logout() {
    await this.authService.logout();
  }

  navigateToSection(route: string) {
    this.router.navigate(['/admin/' + route]);
  }

  irAGestionComidas() {
    this.router.navigate(['/admin/comidas']);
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