import { Component, OnInit } from '@angular/core';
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
  currentDate: string = new Date().toISOString();
  loading = true;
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

  ngOnInit() {
    this.configPreciosComidasService.getConfig().subscribe(config => {
      this.configPrecios = config;
      this.cargarDatos();
    });
    this.mesaService.getMesas().subscribe(mesas => {
      this.mesas = mesas;
      console.log('Mesas cargadas:', this.mesas);
    });
  }

  ionViewWillEnter() {
    // Siempre actualizar a la fecha actual cuando se entra a la vista
    this.currentDate = new Date().toISOString();
    console.log('🔄 Vista Admin iniciada - Fecha actual:', this.currentDate);
    if (this.configPrecios) {
      this.cargarDatos();
    }
  }

  segmentChanged(event: any) {
    this.segmento = event.detail.value;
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
    const tiqueteras = await this.tiqueteraService.getTiqueteras().toPromise();
    if (!tiqueteras) return;
    let movimientos: MovimientoTiquetera[] = [];
    for (const tiquetera of tiqueteras) {
      const movs = await this.tiqueteraService.getMovimientos(tiquetera.id).toPromise();
      if (movs) {
        // Enriquecer cada movimiento con info de la tiquetera y cliente
        movs.forEach(mov => {
          (mov as any).clienteNombre = tiquetera.cliente?.nombre || '';
          (mov as any).saldoAnterior = mov.saldoAnterior;
          (mov as any).saldoNuevo = mov.saldoNuevo;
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
    this.ordenService.getOrdenes().subscribe({
      next: async (ordenes) => {
        // Filtrar por la fecha seleccionada (solo día, mes y año, zona Colombia)
        const fechaSeleccionada = new Date(this.currentDate);
        const getColombiaDate = (dateStr: string) => {
          const date = new Date(dateStr);
          return new Date(date.getFullYear(), date.getMonth(), date.getDate());
        };
        this.ordenesDia = ordenes.filter(orden => {
          const fechaOrden = getColombiaDate(orden.created_at);
          return fechaOrden.getDate() === fechaSeleccionada.getDate() &&
                 fechaOrden.getMonth() === fechaSeleccionada.getMonth() &&
                 fechaOrden.getFullYear() === fechaSeleccionada.getFullYear();
        });
        // Log para depuración
        if (this.ordenesDia.length > 0) {
          console.log('Ejemplo de orden:', this.ordenesDia[0]);
        }
        // Cargar tiquetera activa para cada cliente con cliente_id
        await this.cargarTiqueterasClientes(this.ordenesDia);
        await this.cargarMovimientosDia();
        await this.calcularResumen();
        this.calcularEstadisticasAdicionales();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  private async cargarTiqueterasClientes(ordenes: any[]) {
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

  private getPrecioComidaPrincipal(cliente: any): number {
    if (!this.configPrecios) {
      console.log('    No hay config de precios disponible');
      return 0;
    }
    
    let contexto: any = { esTiquetera: false };
    if (cliente.cliente_id) {
      // Buscar tiquetera activa si está disponible en el cliente
      if (cliente.tiquetera) {
        contexto = {
          esTiquetera: true,
          precioTiquetera: cliente.tiquetera.price || 0,
          ticketsAsignados: cliente.tiquetera.saldoInicial || cliente.tiquetera.total_asignado || 0
        };
      } else {
        contexto = { esTiquetera: true };
      }
    }
    
    console.log('    Contexto para cálculo de precio:', contexto);
    
    const precios = this.preciosComidaService.getPrecios(this.configPrecios, contexto);
    console.log('    Precios calculados:', precios);
    
    // Si el cliente tiene bandeja y sopa, retornar el precio global del completo
    if ((cliente.comidaBandeja || cliente.comida_bandeja) && (cliente.comidaSopa || cliente.comida_sopa)) {
      console.log('    Cliente tiene bandeja Y sopa -> precio completo:', precios.completo);
      return precios.completo;
    }
    
    // Si solo tiene bandeja
    if (cliente.comidaBandeja || cliente.comida_bandeja) {
      console.log('    Cliente tiene solo bandeja -> precio bandeja:', precios.bandeja);
      return precios.bandeja;
    }
    
    // Si solo tiene sopa
    if (cliente.comidaSopa || cliente.comida_sopa) {
      console.log('    Cliente tiene solo sopa -> precio sopa:', precios.sopa);
      return precios.sopa;
    }
    
    console.log('    Cliente no tiene comida principal -> precio 0');
    return 0;
  }

  private getTotalAdicionales(cliente: any): number {
    let adicionales = cliente.productosAdicionales || cliente.productos_adicionales;
    console.log('    Adicionales del cliente:', adicionales);
    
    if (adicionales && adicionales.length > 0) {
      const total = adicionales.reduce(
        (sum: number, p: { producto?: { precio: number }, cantidad: number }) => {
          const precio = Number(p.producto?.precio) || 0;
          const cantidad = p.cantidad || 0;
          const subtotal = precio * cantidad;
          console.log(`      Producto: precio=${precio}, cantidad=${cantidad}, subtotal=${subtotal}`);
          return sum + subtotal;
        }, 0
      );
      console.log('    Total adicionales calculado:', total);
      return total;
    }
    
    console.log('    No hay adicionales -> total 0');
    return 0;
  }

  private calcularSubtotal(cliente: any): number {
    if (!this.configPrecios) {
      console.log('        ❌ No hay configPrecios disponible (Admin)');
      return 0;
    }
    
    let subtotal = 0;
    console.log(`        🧮 Calculando subtotal para cliente (Admin):`, {
      cliente_id: cliente.cliente_id,
      nombre_cliente_efectivo: cliente.nombre_cliente_efectivo,
      comidaBandeja: !!cliente.comidaBandeja,
      comidaSopa: !!cliente.comidaSopa
    });
    
    // Lógica para clientes con tiquetera
    if (cliente.cliente_id) {
      console.log('          📱 Cliente con tiquetera (Admin)');
      // Si pidió cualquier comida principal (bandeja, sopa o ambas), siempre sumar el valor del completo de la tiquetera
      if (cliente.comidaBandeja || cliente.comidaSopa) {
        let contexto: any = { esTiquetera: false };
        if (cliente.tiquetera) {
          contexto = {
            esTiquetera: true,
            precioTiquetera: Number(cliente.tiquetera.price) || 0,
            ticketsAsignados: Number(cliente.tiquetera.saldoInicial) || Number(cliente.tiquetera.total_asignado) || 0
          };
          console.log('          🎫 Contexto tiquetera (Admin):', contexto);
        } else {
          console.log('          ⚠️ Cliente tiene cliente_id pero no tiquetera cargada (Admin)');
        }
        const precios = this.preciosComidaService.getPrecios(this.configPrecios, contexto);
        console.log('          💰 Precios calculados (Admin):', precios);
        subtotal += Number(precios.completo);
        console.log(`          ➕ Sumando precio completo (Admin): ${precios.completo}`);
      } else {
        console.log('          ⚠️ Cliente con tiquetera pero sin comida principal (Admin)');
      }
      
      // Sumar productos adicionales normalmente
      if (cliente.productosAdicionales) {
        console.log(`          🍽️ Productos adicionales (Admin): ${cliente.productosAdicionales.length}`);
        cliente.productosAdicionales.forEach((item: any) => {
          const adicional = Number(item.producto.precio) * item.cantidad;
          subtotal += adicional;
          console.log(`          ➕ Adicional (Admin): ${item.producto.nombre} x${item.cantidad} = ${adicional}`);
        });
      }
      console.log(`          ✅ Subtotal final (tiquetera - Admin): ${subtotal}`);
      return subtotal;
    }
    
    // Lógica para clientes en efectivo
    console.log('          💵 Cliente en efectivo (Admin)');
    if (cliente.comidaBandeja) {
      const precioBandeja = Number(this.preciosComidaService.getPrecios(this.configPrecios, { esTiquetera: false })?.bandeja);
      subtotal += precioBandeja;
      console.log(`          ➕ Bandeja (Admin): ${precioBandeja}`);
    }
    if (cliente.comidaSopa) {
      const precioSopa = Number(this.preciosComidaService.getPrecios(this.configPrecios, { esTiquetera: false })?.sopa);
      subtotal += precioSopa;
      console.log(`          ➕ Sopa (Admin): ${precioSopa}`);
    }
    if (cliente.productosAdicionales) {
      console.log(`          🍽️ Productos adicionales (Admin): ${cliente.productosAdicionales.length}`);
      cliente.productosAdicionales.forEach((item: any) => {
        const adicional = Number(item.producto.precio) * item.cantidad;
        subtotal += adicional;
        console.log(`          ➕ Adicional (Admin): ${item.producto.nombre} x${item.cantidad} = ${adicional}`);
      });
    }
    console.log(`          ✅ Subtotal final (efectivo - Admin): ${subtotal}`);
    return subtotal;
  }

  async cargarVentasTiqueterasDia() {
    try {
      const fechaFormateada = new Date(this.currentDate).toISOString().split('T')[0]; // YYYY-MM-DD
      console.log('🔍 Buscando tiqueteras creadas en (Admin):', fechaFormateada);
      console.log('💳 Valor actual tiquetera ANTES de sumar ventas:', this.resumenDiario.ingresos.tiquetera);
      
      const tiqueterasCreadas = await this.tiqueteraService.getTiqueterasPorFecha(fechaFormateada).toPromise();
      
      if (tiqueterasCreadas && tiqueterasCreadas.length > 0) {
        const totalVentas = tiqueterasCreadas.reduce((sum, tiquetera) => {
          const precio = Number(tiquetera.price) || 0;
          console.log(`💰 Tiquetera creada (Admin): ${tiquetera.cliente?.nombre} - $${precio.toLocaleString()}`);
          return sum + precio;
        }, 0);
        
        console.log(`🎫 Total ventas de tiqueteras creadas (Admin): $${totalVentas.toLocaleString()}`);
        console.log(`💳 Valor tiquetera ANTES de sumar: ${this.resumenDiario.ingresos.tiquetera}`);
        this.resumenDiario.ingresos.tiquetera += totalVentas;
        console.log(`💳 Valor tiquetera DESPUÉS de sumar: ${this.resumenDiario.ingresos.tiquetera}`);
      } else {
        console.log('❌ No se encontraron tiqueteras creadas en esta fecha (Admin)');
      }
    } catch (error) {
      console.error('Error al cargar ventas de tiqueteras (Admin):', error);
    }
  }

  private async calcularResumen() {
    console.log('🚀 INICIANDO calcularResumen() - Admin');
    
    // Reiniciar valores - EXACTO como en cajero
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
    
    console.log('\n=== CALCULANDO RESUMEN ADMIN ===');
    console.log('📅 Fecha seleccionada:', this.currentDate);
    console.log('📅 Fecha formateada para mostrar:', this.resumenDiario.fecha);
    console.log('Total órdenes del día:', this.ordenesDia.length);
    
    this.ordenesDia.forEach((orden, indexOrden) => {
      let estadoNombre: string = '';
      if (typeof orden.estado === 'string') {
        estadoNombre = orden.estado;
      } else if (orden.estado && typeof orden.estado === 'object' && 'nombre' in orden.estado) {
        estadoNombre = (orden.estado as any).nombre;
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
          const subtotal = this.calcularSubtotal(cliente) || 0;
          
          console.log(`    Cliente ${indexCliente + 1}:`, {
            cliente_id: cliente.cliente_id,
            nombre_cliente_efectivo: cliente.nombre_cliente_efectivo,
            comidaBandeja: !!cliente.comidaBandeja,
            comidaSopa: !!cliente.comidaSopa,
            productosAdicionales: cliente.productosAdicionales?.length || 0,
            subtotal: subtotal
          });
          
          if (cliente.cliente_id) {
            this.resumenDiario.ingresos.tiquetera += subtotal;
            console.log(`      ➡️ TIQUETERA: +${subtotal} (total tiquetera: ${this.resumenDiario.ingresos.tiquetera})`);
          } else if (cliente.nombre_cliente_efectivo?.toUpperCase() === 'EFECTIVO') {
            this.resumenDiario.ingresos.efectivo += subtotal;
            console.log(`      ➡️ EFECTIVO: +${subtotal} (total efectivo: ${this.resumenDiario.ingresos.efectivo})`);
          } else {
            console.log(`      ❌ SIN CLASIFICAR: ${subtotal}`);
          }
          
          this.resumenDiario.ordenes.total += subtotal;
          this.totalClientes++;
        });
      } else {
        console.log(`  ❌ Orden excluida por estado: ${estadoNombre}`);
      }
    });
    
    // Sumar precio de tiqueteras creadas en el día
    console.log('\n=== CALCULANDO VENTAS DE TIQUETERAS CREADAS (Admin) ===');
    await this.cargarVentasTiqueterasDia();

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
        estadoNombre = (orden.estado as any).nombre;
      }
      
      if (estadoNombre === 'pagada' || estadoNombre === 'cerrada') {
        let totalOrdenEfectivo = 0;
        let totalOrdenTiquetera = 0;
        let tieneEfectivo = false;
        let tieneTiquetera = false;
        
        orden.clientes?.forEach((cliente) => {
          const subtotal = this.calcularSubtotal(cliente) || 0;
          if (cliente.cliente_id) {
            totalOrdenTiquetera += subtotal;
            tieneTiquetera = true;
          } else if (cliente.nombre_cliente_efectivo?.toUpperCase() === 'EFECTIVO') {
            totalOrdenEfectivo += subtotal;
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
        this.totalConsumos += monto;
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

  getEstadoString(estado: any): string {
    if (!estado) return '';
    if (typeof estado === 'string') return estado;
    if (typeof estado === 'object' && 'nombre' in estado) return estado.nombre;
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
    contenido += `Total Cargas: ${this.formatCurrency(this.totalCargas)}\n`;
    contenido += `Total Consumos: ${this.formatCurrency(this.totalConsumos)}\n\n`;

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

  doRefresh(event: any) {
    this.cargarDatos();
    setTimeout(() => {
      event.target.complete();
    }, 800);
  }
} 