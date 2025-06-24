import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, ToastController } from '@ionic/angular';
import { ActivatedRoute, Router } from '@angular/router';
import { OrdenesService } from '../../services/ordenes.service';
import { EstadoService } from '../../services/estado.service';
import { UserService } from '../../services/users.service';
import { AuthService, User } from '../../services/auth.service';
import { Orden, ClienteOrden } from '../../interfaces/orden.interface';
import { Estado } from '../../interfaces/estado.interface';
import { addIcons } from 'ionicons';
import { arrowBack, pricetagOutline, peopleOutline, timeOutline, calendarOutline, restaurantOutline, cashOutline, checkmarkCircleOutline, alertCircleOutline, chevronDownCircleOutline, cafeOutline } from 'ionicons/icons';
import { TiqueteraService, Tiquetera } from '../../services/tiquetera.service';
import { PreciosComidaService } from '../../services/precios-comida.service';
import { ConfigPreciosComidasService, ConfigPreciosComidas } from '../../services/config-precios-comidas.service';

@Component({
  selector: 'app-pedido-detalle',
  templateUrl: './pedido-detalle.component.html',
  styleUrls: ['./pedido-detalle.component.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule]
})
export class PedidoDetalleComponent implements OnInit {
  orden: Orden | null = null;
  estados: Estado[] = [];
  loading = true;
  loadingError: string | null = null;
  currentUser: User | null = null;
  clientesNombres: { [key: string]: string } = {};
  configPrecios: ConfigPreciosComidas | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private ordenesService: OrdenesService,
    private estadoService: EstadoService,
    private userService: UserService,
    private authService: AuthService,
    private toastCtrl: ToastController,
    private tiqueteraService: TiqueteraService,
    private preciosComidaService: PreciosComidaService,
    private configPreciosComidasService: ConfigPreciosComidasService
  ) {
    addIcons({ 
      arrowBack, 
      pricetagOutline, 
      peopleOutline, 
      timeOutline, 
      calendarOutline, 
      restaurantOutline, 
      cashOutline,
      checkmarkCircleOutline,
      alertCircleOutline,
      chevronDownCircleOutline,
      cafeOutline
    });
  }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    
    // Cargar configuración de precios primero
    this.configPreciosComidasService.getConfig().subscribe({
      next: (config) => {
        this.configPrecios = config;
        this.cargarDatosOrden();
      },
      error: () => {
        console.error('Error cargando configuración de precios');
        this.cargarDatosOrden(); // Continuar sin precios
      }
    });
  }

  cargarDatosOrden() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.ordenesService.getOrden(id).subscribe({
        next: (orden) => {
          // Verificar que la orden pertenece al mesero actual
          if (this.currentUser && orden.mesero?.id !== this.currentUser.id) {
            this.loadingError = 'No tienes permisos para ver esta orden.';
            this.loading = false;
            return;
          }
          
          this.orden = orden;
          this.cargarNombresClientes(this.orden);
          this.cargarTiqueterasClientes();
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
    // Usar la misma lógica que el cajero para obtener nombres de clientes
    orden.clientes.forEach((cliente, index) => {
      if (cliente.cliente_id) {
        // Intentar obtener el nombre real usando el endpoint público
        this.userService.getClienteNombre(cliente.cliente_id).subscribe({
          next: (response) => {
            this.clientesNombres[cliente.cliente_id!] = response.nombre;
          },
          error: (err) => {
            console.warn('Error al obtener nombre del cliente:', err);
            // Fallback a datos mock solo si falla el endpoint
            this.buscarEnMock(cliente.cliente_id!, index);
          }
        });
      }
    });
  }

  private async cargarTiqueterasClientes() {
    if (!this.orden?.clientes) {
      this.loading = false;
      return;
    }

    const promesas: Promise<void>[] = [];
    
    for (const cliente of this.orden.clientes) {
      if (cliente.cliente_id) {
        const promesa = this.tiqueteraService.getTiqueterasByCliente(cliente.cliente_id).toPromise().then(tiqueteras => {
          const activa = (tiqueteras || []).find((t: Tiquetera) => t.estado === 'activa');
          cliente.tiquetera = activa || undefined;
        }).catch(() => { 
          cliente.tiquetera = undefined; 
        });
        promesas.push(promesa);
      }
    }
    
    await Promise.all(promesas);
    this.loading = false;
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
    // Generar nombres basados en el ID para consistencia (mismo algoritmo que el cajero)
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

  getNombreCliente(cliente: ClienteOrden, index: number = 0): string {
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

  getEstadoColor(estadoNombre: string): string {
    switch (estadoNombre?.toLowerCase()) {
      case 'abierta':
        return 'success';
      case 'cerrada':
        return 'warning';
      case 'pagada':
        return 'primary';
      case 'cancelada':
        return 'danger';
      default:
        return 'medium';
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
    this.router.navigate(['/mesero/pedidos-activos']);
  }

  irAMesa() {
    if (this.orden?.mesa?.id) {
      this.router.navigate(['/mesero/orden', this.orden.mesa.id]);
    }
  }

  doRefresh(event: any) {
    this.cargarDatosOrden();
    setTimeout(() => {
      event.target.complete();
    }, 800);
  }

  // Método auxiliar para asegurar que los valores sean números
  toNumber(value: any): number {
    return Number(value) || 0;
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

  getSubtotalCliente(cliente: any): number {
    return this.calcularSubtotal(cliente);
  }
} 