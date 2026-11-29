import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ClienteOrden } from '../../interfaces/orden.interface';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { OrdenService, Orden } from '../../services/orden.service';
import { TiqueteraService, MovimientoTiquetera, Tiquetera } from '../../services/tiquetera.service';
import { PreciosComidaService } from '../../services/precios-comida.service';
import { ConfigPreciosComidasService, ConfigPreciosComidas } from '../../services/config-precios-comidas.service';
import { MesaService, Mesa } from '../../services/mesa.service';
import { addIcons } from 'ionicons';
import { removeCircle, addCircleOutline, arrowBack, refresh, receiptOutline, cardOutline, downloadOutline } from 'ionicons/icons';

interface ResumenDiario {
  fecha: string;
  ingresos: {
    efectivo: number;
    tarjeta: number;
    tiquetera: number;
    total: number;
  };
  ordenes: {
    total: number;
    promedio: number;
    cantidad: number;
  };
  movimientos: MovimientoTiquetera[];
}

@Component({
  selector: 'app-admin-reportes',
  templateUrl: './admin-reportes.component.html',
  styleUrls: ['./admin-reportes.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule]
})
export class AdminReportesComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  currentDate: string = new Date().toISOString();
  loading = true;
  errorMessage: string | null = null;
  segmento = 'resumen';
  
  resumenDiario: ResumenDiario = {
    fecha: new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'numeric', 
      day: 'numeric'
    }),
    ingresos: {
      efectivo: 0,
      tarjeta: 0,
      tiquetera: 0,
      total: 0
    },
    ordenes: {
      total: 0,
      promedio: 0,
      cantidad: 0
    },
    movimientos: []
  };
  
  ordenesDia: Orden[] = [];
  movimientosDia: MovimientoTiquetera[] = [];
  configPrecios: ConfigPreciosComidas | null = null;
  totalClientes: number = 0;
  mesas: Mesa[] = [];

  // Estadísticas adicionales para admin
  ordenesEfectivo: number = 0;
  ordenesTiquetera: number = 0;
  promedioEfectivo: number = 0;
  promedioTiquetera: number = 0;
  totalCargas: number = 0;
  totalConsumos: number = 0;

  constructor(
    private router: Router,
    private ordenService: OrdenService,
    private tiqueteraService: TiqueteraService,
    private preciosComidaService: PreciosComidaService,
    private configPreciosComidasService: ConfigPreciosComidasService,
    private mesaService: MesaService
  ) { 
    addIcons({
      removeCircle,
      addCircleOutline,
      arrowBack,
      refresh,
      receiptOutline,
      cardOutline,
      downloadOutline
    });
  }

  private getFechaLocal(fecha: string | Date): string {
    const date = new Date(fecha);
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  }

  ngOnInit() {
    this.configPreciosComidasService.getConfig().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: config => {
        this.configPrecios = config;
        void this.cargarDatos();
      },
      error: () => {
        this.errorMessage = 'No se pudo cargar la configuración de precios. Intente de nuevo.';
        this.loading = false;
      }
    });
    this.mesaService.getMesas().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: mesas => { this.mesas = mesas; },
      error: error => { console.error('Error al cargar mesas:', error); }
    });
  }

  ionViewWillEnter() {
    // Siempre actualizar a la fecha actual cuando se entra a la vista
    this.currentDate = new Date().toISOString();
    console.log('🔄 Vista Admin iniciada - Fecha actual:', this.currentDate);
    // Solo cargar datos si configPrecios ya está disponible
    if (this.configPrecios) {
      this.cargarDatos();
    }
  }

  segmentChanged(event: { detail: { value?: string | number } }) {
    this.segmento = String(event.detail.value || 'resumen');
  }

  fechaCambiada() {
    console.log('📅 Fecha cambiada a (Admin):', this.currentDate);
    this.cargarDatos();
  }

  async cargarMovimientosDia() {
    this.movimientosDia = [];
    const fechaSeleccionada = new Date(this.currentDate);
    const getColombiaDate = (date: Date | string) => {
      const d = new Date(date);
      return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    };
    const tiqueteras = await firstValueFrom(this.tiqueteraService.getTiqueteras().pipe(takeUntilDestroyed(this.destroyRef)));
    if (!tiqueteras) return;
    let movimientos: MovimientoTiquetera[] = [];
    for (const tiquetera of tiqueteras) {
      const movs = await firstValueFrom(this.tiqueteraService.getMovimientos(tiquetera.id).pipe(takeUntilDestroyed(this.destroyRef)));
      if (movs) {
        // Enriquecer cada movimiento con info de la tiquetera y cliente
        movs.forEach(mov => {
          mov.clienteNombre = tiquetera.cliente?.nombre || '';
        });
        movimientos = movimientos.concat(movs);
      }
    }
    // Filtrar movimientos por la fecha seleccionada
    this.movimientosDia = movimientos.filter(mov => {
      const fechaMov = getColombiaDate(mov.fecha);
      return fechaMov.getDate() === fechaSeleccionada.getDate() &&
             fechaMov.getMonth() === fechaSeleccionada.getMonth() &&
             fechaMov.getFullYear() === fechaSeleccionada.getFullYear();
    });
  }

  async cargarDatos() {
    this.loading = true;
    this.errorMessage = null;
    try {
      if (!this.configPrecios) {
        this.configPrecios = await firstValueFrom(this.configPreciosComidasService.getConfig().pipe(takeUntilDestroyed(this.destroyRef)));
      }
      const ordenes = await firstValueFrom(this.ordenService.getOrdenes().pipe(takeUntilDestroyed(this.destroyRef)));
      const fecha = this.getFechaLocal(this.currentDate);
      this.ordenesDia = ordenes.filter(orden => this.getFechaLocal(orden.created_at) === fecha);
      await this.cargarTiqueterasClientes(this.ordenesDia);
      await this.cargarMovimientosDia();
      await this.calcularResumen();
      this.calcularEstadisticasAdicionales();
    } catch (error) {
      this.errorMessage = 'No se pudo cargar el reporte completo. Intente de nuevo.';
      console.error('Error al cargar el reporte diario:', error);
    } finally {
      this.loading = false;
    }
  }

  private async cargarTiqueterasClientes(ordenes: Orden[]) {
    const promesas: Promise<void>[] = [];
    for (const orden of ordenes) {
      if (orden.clientes) {
        for (const cliente of orden.clientes) {
          if (cliente.cliente_id) {
            // Buscar tiquetera activa y asignarla al cliente
            const promesa = firstValueFrom(this.tiqueteraService.getTiqueterasByCliente(cliente.cliente_id).pipe(takeUntilDestroyed(this.destroyRef))).then(tiqueteras => {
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

  private calcularSubtotal(cliente: ClienteOrden): { principal: number, adicionales: number } {
    if (!this.configPrecios) {
      return { principal: 0, adicionales: 0 };
    }
    let principal = 0;
    let adicionales = 0;
    // Cliente con tiquetera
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
        const precios = this.preciosComidaService.getPrecios(this.configPrecios, contexto);
        principal += Number(precios.completo);
      }
      if (cliente.productosAdicionales) {
        cliente.productosAdicionales.forEach((item) => {
          adicionales += (Number(item.producto?.precio) || 0) * (Number(item.cantidad) || 0);
        });
      }
      return { principal, adicionales };
    }
    // Cliente en efectivo
    if (cliente.comidaBandeja) {
      principal += Number(this.preciosComidaService.getPrecios(this.configPrecios, { esTiquetera: false })?.bandeja);
    }
    if (cliente.comidaSopa) {
      principal += Number(this.preciosComidaService.getPrecios(this.configPrecios, { esTiquetera: false })?.sopa);
    }
    if (cliente.productosAdicionales) {
      cliente.productosAdicionales.forEach((item) => {
        adicionales += (Number(item.producto?.precio) || 0) * (Number(item.cantidad) || 0);
      });
    }
    return { principal, adicionales };
  }

  private async calcularResumen() {
    // Reiniciar valores
    this.resumenDiario = {
      fecha: new Date(this.currentDate).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric'
      }),
      ingresos: {
        efectivo: 0,
        tarjeta: 0,
        tiquetera: 0,
        total: 0
      },
      ordenes: {
        total: 0,
        promedio: 0,
        cantidad: 0
      },
      movimientos: [...this.movimientosDia]
    };
    this.totalClientes = 0;
    let totalOrdenes = 0;

    // Sumar solo ventas de tiqueteras creadas en el día
    const fechaFormateada = this.getFechaLocal(this.currentDate);
    console.log('\n=== CALCULANDO VENTAS DE TIQUETERAS CREADAS (Admin) ===');
    const tiqueterasCreadas = await firstValueFrom(this.tiqueteraService.getTiqueterasPorFecha(fechaFormateada).pipe(takeUntilDestroyed(this.destroyRef)));
    let totalVentas = 0;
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
    this.resumenDiario.ingresos.tiquetera = totalVentas;

    console.log('\n=== CALCULANDO RESUMEN ADMIN ===');
    console.log('📅 Fecha seleccionada:', this.currentDate);
    console.log('📅 Fecha formateada para mostrar:', this.resumenDiario.fecha);
    console.log('Total órdenes del día:', this.ordenesDia.length);
    
    this.ordenesDia.forEach((orden, indexOrden) => {
      let estadoNombre: string = '';
      if (typeof orden.estado === 'string') {
        estadoNombre = orden.estado;
      } else if (orden.estado && typeof orden.estado === 'object' && 'nombre' in orden.estado) {
        estadoNombre = this.getEstadoString(orden.estado);
      }
      
      console.log(`\nOrden ${indexOrden + 1} (${orden.id.substring(0, 8)}):`, {
        estado: estadoNombre,
        total: orden.total,
        created_at: orden.created_at,
        clientes: orden.clientes?.length || 0
      });
      
      if (estadoNombre === 'pagada' || estadoNombre === 'cerrada') {
        totalOrdenes++;
        console.log(`  ✅ Orden incluida en cálculo`);
        
        orden.clientes?.forEach((cliente, indexCliente) => {
          const { principal, adicionales } = this.calcularSubtotal(cliente);
          if (cliente.cliente_id) {
            // El principal ya fue cobrado al vender la tiquetera.
            this.resumenDiario.ingresos.efectivo += adicionales;
          } else {
            this.resumenDiario.ingresos.efectivo += principal + adicionales;
          }
          this.resumenDiario.ordenes.total += principal + adicionales;
          this.totalClientes++;
        });
      } else {
        console.log(`  ❌ Orden excluida por estado: ${estadoNombre}`);
      }
    });
    

    // Calcular totales y promedios - EXACTO como en cajero
    this.resumenDiario.ordenes.cantidad = totalOrdenes;
    this.resumenDiario.ingresos.total = 
      Number(this.resumenDiario.ingresos.efectivo) + 
      Number(this.resumenDiario.ingresos.tarjeta) + 
      Number(this.resumenDiario.ingresos.tiquetera);
    this.resumenDiario.ordenes.promedio = 
      totalOrdenes > 0 
        ? Math.round(Number(this.resumenDiario.ordenes.total) / totalOrdenes) 
        : 0;
    
    console.log('\n=== RESUMEN FINAL ADMIN ===');
    console.log('Efectivo:', this.resumenDiario.ingresos.efectivo);
    console.log('Tiquetera:', this.resumenDiario.ingresos.tiquetera);
    console.log('Total:', this.resumenDiario.ingresos.total);
    console.log('Cantidad órdenes:', this.resumenDiario.ordenes.cantidad);
    console.log('Promedio:', this.resumenDiario.ordenes.promedio);
    console.log('Total clientes:', this.totalClientes);
  }

  private calcularEstadisticasAdicionales() {
    // Resetear estadísticas adicionales
    this.ordenesEfectivo = 0;
    this.ordenesTiquetera = 0;
    let totalEfectivo = 0;
    let totalTiquetera = 0;
    this.totalCargas = 0;
    this.totalConsumos = 0;

    console.log('Calculando estadísticas adicionales...');

    // Calcular estadísticas basadas en la misma lógica de calcularResumen
    this.ordenesDia.forEach((orden) => {
      let estadoNombre: string = '';
      if (typeof orden.estado === 'string') {
        estadoNombre = orden.estado;
      } else if (orden.estado && typeof orden.estado === 'object' && 'nombre' in orden.estado) {
        estadoNombre = this.getEstadoString(orden.estado);
      }
      
      if (estadoNombre === 'pagada' || estadoNombre === 'cerrada') {
        let totalOrdenEfectivo = 0;
        let totalOrdenTiquetera = 0;
        let tieneEfectivo = false;
        let tieneTiquetera = false;
        
        orden.clientes?.forEach((cliente) => {
          const { principal, adicionales } = this.calcularSubtotal(cliente);
          if (cliente.cliente_id) {
            totalOrdenTiquetera += principal;
            tieneTiquetera = true;
            totalOrdenEfectivo += adicionales;
            tieneEfectivo ||= adicionales > 0;
          } else {
            totalOrdenEfectivo += principal + adicionales;
            tieneEfectivo = true;
          }
        });
        
        if (tieneEfectivo) {
          this.ordenesEfectivo++;
          totalEfectivo += totalOrdenEfectivo;
        }
        if (tieneTiquetera) {
          this.ordenesTiquetera++;
          totalTiquetera += totalOrdenTiquetera;
        }
      }
    });

    // Calcular promedios
    this.promedioEfectivo = this.ordenesEfectivo > 0 ? Math.round(totalEfectivo / this.ordenesEfectivo) : 0;
    this.promedioTiquetera = this.ordenesTiquetera > 0 ? Math.round(totalTiquetera / this.ordenesTiquetera) : 0;

    // Calcular totales de movimientos
    for (const movimiento of this.movimientosDia) {
      const monto = parseFloat(movimiento.monto?.toString() || '0');
      if (movimiento.tipo === 'carga') {
        this.totalCargas += monto;
      } else if (movimiento.tipo === 'consumo') {
        this.totalConsumos += Math.abs(monto);
      }
    }

    console.log('Estadísticas adicionales calculadas:', {
      ordenesEfectivo: this.ordenesEfectivo,
      ordenesTiquetera: this.ordenesTiquetera,
      promedioEfectivo: this.promedioEfectivo,
      promedioTiquetera: this.promedioTiquetera,
      totalCargas: this.totalCargas,
      totalConsumos: this.totalConsumos
    });
  }

  formatCurrency(amount: number): string {
    // Asegurar que sea un número válido
    const numericAmount = Number(amount) || 0;
    
    return numericAmount.toLocaleString('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
  }

  getEstadoString(estado: unknown): string {
    if (!estado) return '';
    if (typeof estado === 'string') return estado;
    if (typeof estado === 'object' && 'nombre' in estado) return String(estado.nombre);
    return '';
  }

  getNumeroMesa(mesa_id: string): string {
    console.log('Buscando mesa para mesa_id:', mesa_id, 'en', this.mesas);
    const mesa = this.mesas.find(m => m.id === mesa_id);
    return mesa ? mesa.numero.toString() : mesa_id || 'N/A';
  }

  volver() {
    this.router.navigate(['/admin']);
  }

  exportarReporte() {
    if (this.loading || this.errorMessage) return;
    // Crear contenido del reporte
    const fecha = new Date(this.currentDate).toLocaleDateString();
    let contenido = `REPORTE DIARIO - ${fecha}\n\n`;
    
    contenido += `RESUMEN DE VENTAS\n`;
    contenido += `Ingresos Totales: ${this.formatCurrency(this.resumenDiario.ingresos.total)}\n`;
    contenido += `Efectivo: ${this.formatCurrency(this.resumenDiario.ingresos.efectivo)}\n`;
    contenido += `Tiquetera: ${this.formatCurrency(this.resumenDiario.ingresos.tiquetera)}\n`;
    contenido += `Total Órdenes: ${this.resumenDiario.ordenes.cantidad}\n`;
    contenido += `Valor Promedio: ${this.formatCurrency(this.resumenDiario.ordenes.promedio)}\n`;
    contenido += `Total Clientes: ${this.totalClientes}\n\n`;

    contenido += `ESTADÍSTICAS DETALLADAS\n`;
    contenido += `Órdenes por Efectivo: ${this.ordenesEfectivo}\n`;
    contenido += `Órdenes por Tiquetera: ${this.ordenesTiquetera}\n`;
    contenido += `Promedio por Efectivo: ${this.formatCurrency(this.promedioEfectivo)}\n`;
    contenido += `Promedio por Tiquetera: ${this.formatCurrency(this.promedioTiquetera)}\n`;
    contenido += `Total Cargas: ${this.totalCargas.toLocaleString('es-CO') + ' tickets'}\n`;
    contenido += `Total Consumos: ${this.totalConsumos.toLocaleString('es-CO') + ' tickets'}\n\n`;

    // Crear y descargar archivo
    const blob = new Blob([contenido], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporte-${fecha.replace(/\//g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  async doRefresh(event: { target: { complete: () => Promise<void> } }) {
    try {
      await this.cargarDatos();
    } finally {
      await event.target.complete();
    }
  }
}
