import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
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
  selector: 'app-reporte-diario',
  templateUrl: './reporte-diario.component.html',
  styleUrls: ['./reporte-diario.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule]
})
export class ReporteDiarioComponent implements OnInit {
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
    console.log('🔄 Vista iniciada - Fecha actual:', this.currentDate);
    this.cargarDatos();
  }

  segmentChanged(event: any) {
    this.segmento = event.detail.value;
  }

  fechaCambiada() {
    console.log('📅 Fecha cambiada a:', this.currentDate);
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

  async cargarVentasTiqueterasDia() {
    try {
      const fechaFormateada = new Date(this.currentDate).toISOString().split('T')[0]; // YYYY-MM-DD
      console.log('🔍 Buscando tiqueteras creadas en:', fechaFormateada);
      
      const tiqueterasCreadas = await this.tiqueteraService.getTiqueterasPorFecha(fechaFormateada).toPromise();
      
      if (tiqueterasCreadas && tiqueterasCreadas.length > 0) {
        const totalVentas = tiqueterasCreadas.reduce((sum, tiquetera) => {
          const precio = Number(tiquetera.price) || 0;
          console.log(`💰 Tiquetera creada: ${tiquetera.cliente?.nombre} - $${precio.toLocaleString()}`);
          return sum + precio;
        }, 0);
        
        console.log(`🎫 Total ventas de tiqueteras creadas: $${totalVentas.toLocaleString()}`);
        this.resumenDiario.ingresos.tiquetera += totalVentas;
      } else {
        console.log('❌ No se encontraron tiqueteras creadas en esta fecha');
      }
    } catch (error) {
      console.error('Error al cargar ventas de tiqueteras:', error);
    }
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
      console.log('        ❌ No hay configPrecios disponible');
      return 0;
    }
    
    let subtotal = 0;
    console.log(`        🧮 Calculando subtotal para cliente:`, {
      cliente_id: cliente.cliente_id,
      nombre_cliente_efectivo: cliente.nombre_cliente_efectivo,
      comidaBandeja: !!cliente.comidaBandeja,
      comidaSopa: !!cliente.comidaSopa
    });
    
    // Lógica para clientes con tiquetera
    if (cliente.cliente_id) {
      console.log('          📱 Cliente con tiquetera');
      // Si pidió cualquier comida principal (bandeja, sopa o ambas), siempre sumar el valor del completo de la tiquetera
      if (cliente.comidaBandeja || cliente.comidaSopa) {
        let contexto: any = { esTiquetera: false };
        if (cliente.tiquetera) {
          contexto = {
            esTiquetera: true,
            precioTiquetera: Number(cliente.tiquetera.price) || 0,
            ticketsAsignados: Number(cliente.tiquetera.saldoInicial) || Number(cliente.tiquetera.total_asignado) || 0
          };
          console.log('          🎫 Contexto tiquetera:', contexto);
        } else {
          console.log('          ⚠️ Cliente tiene cliente_id pero no tiquetera cargada');
        }
        const precios = this.preciosComidaService.getPrecios(this.configPrecios, contexto);
        console.log('          💰 Precios calculados:', precios);
        subtotal += Number(precios.completo);
        console.log(`          ➕ Sumando precio completo: ${precios.completo}`);
      } else {
        console.log('          ⚠️ Cliente con tiquetera pero sin comida principal');
      }
      
      // Sumar productos adicionales normalmente
      if (cliente.productosAdicionales) {
        console.log(`          🍽️ Productos adicionales: ${cliente.productosAdicionales.length}`);
        cliente.productosAdicionales.forEach((item: any) => {
          const adicional = Number(item.producto.precio) * item.cantidad;
          subtotal += adicional;
          console.log(`          ➕ Adicional: ${item.producto.nombre} x${item.cantidad} = ${adicional}`);
        });
      }
      console.log(`          ✅ Subtotal final (tiquetera): ${subtotal}`);
      return subtotal;
    }
    
    // Lógica para clientes en efectivo
    console.log('          💵 Cliente en efectivo');
    if (cliente.comidaBandeja) {
      const precioBandeja = Number(this.preciosComidaService.getPrecios(this.configPrecios, { esTiquetera: false })?.bandeja);
      subtotal += precioBandeja;
      console.log(`          ➕ Bandeja: ${precioBandeja}`);
    }
    if (cliente.comidaSopa) {
      const precioSopa = Number(this.preciosComidaService.getPrecios(this.configPrecios, { esTiquetera: false })?.sopa);
      subtotal += precioSopa;
      console.log(`          ➕ Sopa: ${precioSopa}`);
    }
    if (cliente.productosAdicionales) {
      console.log(`          🍽️ Productos adicionales: ${cliente.productosAdicionales.length}`);
      cliente.productosAdicionales.forEach((item: any) => {
        const adicional = Number(item.producto.precio) * item.cantidad;
        subtotal += adicional;
        console.log(`          ➕ Adicional: ${item.producto.nombre} x${item.cantidad} = ${adicional}`);
      });
    }
    console.log(`          ✅ Subtotal final (efectivo): ${subtotal}`);
    return subtotal;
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
    
    console.log('\n=== CALCULANDO RESUMEN ===');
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
    console.log('\n=== CALCULANDO VENTAS DE TIQUETERAS CREADAS ===');
    await this.cargarVentasTiqueterasDia();

    // Calcular totales y promedios
    this.resumenDiario.ordenes.cantidad = totalOrdenes;
    this.resumenDiario.ingresos.total = 
      Number(this.resumenDiario.ingresos.efectivo) + 
      Number(this.resumenDiario.ingresos.tarjeta) + 
      Number(this.resumenDiario.ingresos.tiquetera);
    this.resumenDiario.ordenes.promedio = 
      totalOrdenes > 0 
        ? Math.round(Number(this.resumenDiario.ordenes.total) / totalOrdenes) 
        : 0;
    
    console.log('\n=== RESUMEN FINAL ===');
    console.log('Efectivo:', this.resumenDiario.ingresos.efectivo);
    console.log('Tiquetera:', this.resumenDiario.ingresos.tiquetera);
    console.log('Total:', this.resumenDiario.ingresos.total);
    console.log('Cantidad órdenes:', this.resumenDiario.ordenes.cantidad);
    console.log('Promedio:', this.resumenDiario.ordenes.promedio);
    console.log('Total clientes:', this.totalClientes);
  }

  formatCurrency(amount: number): string {
    return amount.toLocaleString('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    });
  }

  volver() {
    this.router.navigate(['/cajero']);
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

  exportarReporte() {
    // Crear contenido del reporte
    const fecha = new Date(this.currentDate).toLocaleDateString();
    let contenido = `REPORTE DIARIO - ${fecha}\n\n`;
    
    contenido += `RESUMEN DE VENTAS\n`;
    contenido += `Ingresos Totales: ${this.formatCurrency(this.resumenDiario.ingresos.total)}\n`;
    contenido += `Efectivo: ${this.formatCurrency(this.resumenDiario.ingresos.efectivo)}\n`;
    contenido += `Tiquetera: ${this.formatCurrency(this.resumenDiario.ingresos.tiquetera)}\n\n`;

    contenido += `ESTADÍSTICAS DE ÓRDENES\n`;
    contenido += `Total Órdenes: ${this.resumenDiario.ordenes.cantidad}\n`;
    contenido += `Valor Promedio: ${this.formatCurrency(this.resumenDiario.ordenes.promedio)}\n`;
    contenido += `Total Clientes: ${this.totalClientes}\n\n`;

    contenido += `ÓRDENES DEL DÍA\n`;
    this.ordenesDia.forEach(orden => {
      contenido += `Orden #${orden.id.slice(-5)} - Total: ${this.formatCurrency(orden.total)} - Estado: ${this.getEstadoString(orden.estado)}\n`;
    });
    contenido += `\n`;

    contenido += `MOVIMIENTOS DE TIQUETERAS\n`;
    this.movimientosDia.forEach(movimiento => {
      contenido += `${movimiento.tipo.toUpperCase()} - Monto: ${this.formatCurrency(movimiento.monto)} - Tiquetera: ${movimiento.tiquetera_id}\n`;
    });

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