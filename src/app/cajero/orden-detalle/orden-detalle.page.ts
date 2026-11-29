import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, ToastController, NavController } from '@ionic/angular';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { OrdenesService } from 'src/app/services/ordenes.service';
import { EstadoService } from 'src/app/services/estado.service';
import { UserService } from 'src/app/services/users.service';
import { Orden, ClienteOrden } from 'src/app/interfaces/orden.interface';
import { Estado } from 'src/app/interfaces/estado.interface';
import { addIcons } from 'ionicons';
import { cashOutline, ticketOutline, fastFoodOutline, pricetagOutline } from 'ionicons/icons';
import { PreciosComidaService } from 'src/app/services/precios-comida.service';
import { ConfigPreciosComidasService, ConfigPreciosComidas } from 'src/app/services/config-precios-comidas.service';
import { TiqueteraService, Tiquetera } from 'src/app/services/tiquetera.service';

@Component({
  selector: 'app-orden-detalle',
  templateUrl: './orden-detalle.page.html',
  styleUrls: ['./orden-detalle.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule]
})
export class OrdenDetallePage implements OnInit {

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private ordenesService = inject(OrdenesService);
  private estadoService = inject(EstadoService);
  private userService = inject(UserService);
  private toastCtrl = inject(ToastController);
  private navCtrl = inject(NavController);
  private preciosComidaService = inject(PreciosComidaService);
  private configPreciosComidasService = inject(ConfigPreciosComidasService);
  private tiqueteraService = inject(TiqueteraService);

  orden: Orden | null = null;
  estados: Estado[] = [];
  estadosOrden: any[] = [];
  estadoSeleccionadoId: string | null = null;
  loading = true;
  loadingError: string | null = null;
  clientesNombres: { [key: string]: string } = {}; // Cache para nombres de clientes
  configPrecios: ConfigPreciosComidas | null = null;
  tiqueterasPorCliente: { [clienteId: string]: Tiquetera | null } = {};

  constructor() {
    addIcons({ cashOutline, ticketOutline, fastFoodOutline, pricetagOutline });
  }

  ngOnInit() {
    this.loadingError = null;
    this.configPreciosComidasService.getConfig().subscribe({
      next: (config) => {
        this.configPrecios = config;
        this.cargarDatosOrden();
      },
      error: (err) => {
        this.loadingError = 'Error al cargar la configuración de precios.';
        this.loading = false;
      }
    });
  }

  cargarDatosOrden() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      forkJoin({
        orden: this.ordenesService.getOrden(id),
        estados: this.estadoService.getEstadosOrden()
      }).subscribe({
        next: ({ orden, estados }) => {
          this.orden = orden;
          this.estados = estados;
          this.estadoSeleccionadoId = orden.estado.id;
          this.loading = false;
          this.cargarNombresClientes(this.orden!);
          this.cargarTiqueterasClientes(this.orden!.clientes);
        },
        error: (err) => {
          this.loadingError = 'Error al cargar los datos de la orden.';
          this.loading = false;
        }
      });
    } else {
      this.loading = false;
      this.loadingError = 'No se proporcionó un ID de orden.';
    }
  }

  cargarNombresClientes(orden: Orden) {
    // Obtener nombres de clientes tiquetera usando el nuevo endpoint público
    orden.clientes.forEach((cliente, index) => {
      if (cliente.cliente_id) {
        this.userService.getClienteNombre(cliente.cliente_id).subscribe({
          next: (response) => {
            this.clientesNombres[cliente.cliente_id!] = response.nombre;
          },
          error: (err) => {
            console.error('Error al obtener nombre del cliente:', err);
            // Fallback a datos mock solo si falla el endpoint
            this.buscarEnMock(cliente.cliente_id!, index);
          }
        });
      }
    });
  }

  private buscarEnMock(clienteId: string, index: number) {
    try {
      // Buscar en datos mock como fallback
      const usersMock = this.userService.getUsersMock();
      const clienteMock = usersMock.find(u => u.id === clienteId);
      
      if (clienteMock) {
        this.clientesNombres[clienteId] = clienteMock.nombre;
      } else {
        // Crear datos mock adicionales para IDs no encontrados
        const nombresMockAdicionales = this.generarNombreMock(clienteId, index);
        this.clientesNombres[clienteId] = nombresMockAdicionales;
      }
    } catch (error) {
      console.error('Error en fallback mock:', error);
      this.clientesNombres[clienteId] = `Cliente Tiquetera ${index + 1}`;
    }
  }

  private generarNombreMock(clienteId: string, index: number): string {
    // Generar nombres basados en el ID para consistencia
    const nombres = [
      'Ana García López', 'Carlos Mendoza Silva', 'María Rodríguez Torres',
      'Luis Fernando Castro', 'Carmen Jiménez Ruiz', 'Roberto Vargas Morales',
      'Isabella Herrera Campos', 'Diego Ramírez Vega', 'Sofía Delgado Ortiz',
      'Andrés Peña Gutiérrez'
    ];
    
    // Usar el último carácter del ID para seleccionar un nombre
    const lastChar = clienteId.slice(-1);
    const charCode = lastChar.charCodeAt(0);
    const nombreIndex = charCode % nombres.length;
    
    return nombres[nombreIndex];
  }

  obtenerNombreCliente(cliente: ClienteOrden, index: number): string {
    if (cliente.cliente_id) {
      // Es cliente tiquetera, usar nombre real si está disponible
      const nombreCacheado = this.clientesNombres[cliente.cliente_id];
      if (nombreCacheado) {
        return nombreCacheado;
      }
      // Si no está en cache, mostrar texto de carga
      return 'Cargando nombre...';
    } else {
      // Es cliente en efectivo
      return cliente.nombre_cliente_efectivo || `Cliente Efectivo ${index + 1}`;
    }
  }

  obtenerPrecioComida(cliente: ClienteOrden, tipo: 'bandeja' | 'sopa', comoNumero: boolean = false): number | string {
    if (!this.configPrecios) return comoNumero ? 0 : '';
    let contexto: any = { esTiquetera: false };
    if (cliente.cliente_id && this.tiqueterasPorCliente[cliente.cliente_id]) {
      const tiquetera = this.tiqueterasPorCliente[cliente.cliente_id]!;
      contexto = {
        esTiquetera: true,
        precioTiquetera: tiquetera.price || 0,
        ticketsAsignados: tiquetera.saldoInicial || tiquetera.total_asignado || 0
      };
    }
    const precios = this.preciosComidaService.getPrecios(this.configPrecios, contexto);
    if (comoNumero) {
      return tipo === 'bandeja' ? precios.bandeja : precios.sopa;
    }
    return tipo === 'bandeja' ? this.preciosComidaService.formatearPrecio(precios.bandeja) : this.preciosComidaService.formatearPrecio(precios.sopa);
  }

  calcularSubtotal(cliente: ClienteOrden): number {
    let subtotal = 0;

    // Lógica para clientes con tiquetera
    if (cliente.cliente_id) {
      // ¿Pidió bandeja y sopa? Entonces es un "completo"
      if (cliente.comidaBandeja && cliente.comidaSopa) {
        // Usar el precio global del completo
        if (!this.configPrecios) return 0;
        let contexto: any = { esTiquetera: false };
        if (cliente.cliente_id && this.tiqueterasPorCliente[cliente.cliente_id]) {
          const tiquetera = this.tiqueterasPorCliente[cliente.cliente_id]!;
          contexto = {
            esTiquetera: true,
            precioTiquetera: tiquetera.price || 0,
            ticketsAsignados: tiquetera.saldoInicial || tiquetera.total_asignado || 0
          };
        }
        const precios = this.preciosComidaService.getPrecios(this.configPrecios, contexto);
        subtotal += precios.completo;
      } else if (cliente.comidaBandeja) {
        // Solo bandeja
        subtotal += Number(this.obtenerPrecioComida(cliente, 'bandeja', true));
      } else if (cliente.comidaSopa) {
        // Solo sopa
        subtotal += Number(this.obtenerPrecioComida(cliente, 'sopa', true));
      }
      // Sumar adicionales
      if (cliente.productosAdicionales) {
        cliente.productosAdicionales.forEach(item => {
          subtotal += (Number(item.producto.precio) * item.cantidad);
        });
      }
      return subtotal;
    }

    // Lógica para clientes en efectivo
    if (cliente.comidaBandeja) {
      subtotal += Number(this.obtenerPrecioComida(cliente, 'bandeja', true));
    }
    if (cliente.comidaSopa) {
      subtotal += Number(this.obtenerPrecioComida(cliente, 'sopa', true));
    }
    if (cliente.productosAdicionales) {
      cliente.productosAdicionales.forEach(item => {
        subtotal += (Number(item.producto.precio) * item.cantidad);
      });
    }
    return subtotal;
  }

  formatearMoneda(valor: number): string {
    return '$ ' + valor.toLocaleString('es-CO', { minimumFractionDigits: 0 });
  }
  
  actualizarEstadoOrden() {
    if (!this.orden || !this.estadoSeleccionadoId) return;

    this.ordenesService.updateOrdenEstado(this.orden.id, this.estadoSeleccionadoId).subscribe({
      next: (ordenActualizada: Orden) => {
        this.orden = ordenActualizada;
        this.mostrarToast('Estado de la orden actualizado con éxito.', 'success');
      },
      error: (error: any) => {
        console.error('Error al actualizar la orden', error);
        this.mostrarToast('Error al actualizar el estado.', 'danger');
      }
    });
  }

  async mostrarToast(mensaje: string, color: 'success' | 'danger') {
    const toast = await this.toastCtrl.create({
      message: mensaje,
      duration: 2000,
      color: color
    });
    toast.present();
  }
  
  volver() {
    this.navCtrl.back();
  }

  getEstadoId(nombre: string): string | null {
    const estado = this.estados.find(e => e.nombre.toLowerCase() === nombre.toLowerCase());
    return estado ? estado.id : null;
  }

  forzarCerrarOrden() {
    const estadoCerradaId = this.getEstadoId('cerrada');
    if (!estadoCerradaId) {
      void this.mostrarToast('No se encontró el estado cerrada.', 'danger');
      return;
    }
    this.estadoSeleccionadoId = estadoCerradaId;
    this.actualizarEstadoOrden();
  }

  cargarTiqueterasClientes(clientes: ClienteOrden[]) {
    for (const cliente of clientes) {
      if (cliente.cliente_id) {
        this.tiqueteraService.getTiqueterasByCliente(cliente.cliente_id).subscribe(tiqueteras => {
          const activa = tiqueteras.find(t => t.estado === 'activa');
          this.tiqueterasPorCliente[cliente.cliente_id!] = activa || null;
        });
      }
    }
  }
}
