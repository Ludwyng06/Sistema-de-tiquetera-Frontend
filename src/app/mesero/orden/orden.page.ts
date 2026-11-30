import { apiErrorMessage, PendingMutation } from '../../services/api-feedback';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, ToastController, ModalController } from '@ionic/angular';
import { ActivatedRoute, Router } from '@angular/router';
import { MesaService, Mesa } from '../../services/mesa.service';
import { ProductoService } from '../../services/producto.service';
import { Producto } from '../../interfaces/producto.interface';
import { OrdenService } from '../../services/orden.service';
import { UserService, UserDTO } from '../../services/users.service';
import { AuthService, User } from '../../services/auth.service';
import { TiqueteraService, Tiquetera } from '../../services/tiquetera.service';
import { addIcons } from 'ionicons';
import { personCircleOutline, closeCircle, search, addCircleOutline, restaurantOutline, cafeOutline } from 'ionicons/icons';
import { ClienteBusquedaModalComponent } from './cliente-busqueda.modal';
import { ComidaSeleccionModalComponent } from './comida-seleccion-modal/comida-seleccion-modal.component';
import { OrdenesService } from 'src/app/services/ordenes.service';
import { ClienteOrdenDto, CreateOrdenDto } from 'src/app/interfaces/orden.interface';
import { EstadoService } from 'src/app/services/estado.service';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';

// Tipo extendido para manejar la UI.
// Hereda las propiedades opcionales del DTO y añade las que necesita la UI.
type ClienteParaOrden = Partial<ClienteOrdenDto> & {
  id?: string; // ID del cliente si es de tiquetera
  nombre?: string;
  pin?: string;
  metodoPago: 'efectivo' | 'tiquetera' | '';
  
  // Resumen visual para la tarjeta del cliente
  resumenComida?: {
    bandeja: string | null;
    sopa: string | null;
    adicionales: { nombre: string | undefined, cantidad: number | undefined }[];
  };

  // Propiedad que usa el modal de selección de comida para la UI
  tipo_comida_seleccion?: 'completo' | 'bandeja' | 'sopa';
};

@Component({
  selector: 'app-orden',
  templateUrl: './orden.page.html',
  styleUrls: ['./orden.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule]
})
export class OrdenPage implements OnInit {
  mesaId: string = '';
  mesa: Mesa | null = null;
  cliente: UserDTO | null = null;
  productos: Producto[] = [];
  productosSeleccionados: { producto: Producto, cantidad: number }[] = [];
  metodoPago: string = '';
  tipoOrden: string = '';
  busquedaCliente: string = '';
  busquedaPin: string = '';
  resultadosClientes: UserDTO[] = [];
  resultadosProductos: Producto[] = [];
  private mutation = new PendingMutation();
  submitting = false;
  loading = true;
  busquedaProducto: string = '';
  mesero: User | null = null;
  tiqueteraActiva: Tiquetera | null = null;
  mensajePinNoEncontrado: string = '';
  resultadoPinCliente: string = '';
  clientePorPin: UserDTO | null = null;
  cantidadClientes: number = 1;
  clientesSeleccionados: (ClienteParaOrden | null)[] = [];
  private estadoInicialId: string | undefined;
  private productosLoaded = false;
  loadingError: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mesaService: MesaService,
    private productoService: ProductoService,
    private ordenService: OrdenService,
    private userService: UserService,
    private authService: AuthService,
    private tiqueteraService: TiqueteraService,
    private toastCtrl: ToastController,
    private modalCtrl: ModalController,
    private ordenesService: OrdenesService,
    private estadoService: EstadoService
  ) {
    addIcons({
      'person-circle-outline': personCircleOutline,
      'close-circle': closeCircle,
      'search': search,
      'add-circle-outline': addCircleOutline,
      'restaurant-outline': restaurantOutline,
      'cafe-outline': cafeOutline
    });
  }

  async ngOnInit() {
    this.mesaId = this.route.snapshot.paramMap.get('id') || '';
    this.loading = true;
    this.loadingError = null;
    this.mesa = null;
    this.estadoInicialId = undefined;
    this.productosLoaded = false;

    // 1. Cargar mesero (usuario autenticado)
    this.mesero = this.authService.getCurrentUser();
    if (!this.mesero) {
      await this.authService.loadStoredUser();
      this.mesero = this.authService.getCurrentUser();
    }
    if (!this.mesero) {
      this.loadingError = 'No se pudo obtener el usuario autenticado. Por favor, vuelve a iniciar sesión.';
      this.loading = false;
      return;
    }

    // 2. Cargar mesa
    this.cargarMesa();
    // 3. Cargar productos
    this.cargarProductos();
    // 4. Cargar estado inicial
    this.estadoService.getEstados().subscribe(estados => {
      const estadoDisponible = estados.find(e => e.nombre.trim().toLowerCase() === 'disponible');
      if (estadoDisponible) {
        this.estadoInicialId = String(estadoDisponible.id);
      } else {
        this.loadingError = 'No se encontró el estado "disponible". Contacta al administrador.';
        this.loading = false;
      }
      this.checkLoadingDone();
    }, err => {
      this.loadingError = apiErrorMessage(err, 'Error al cargar los estados. Intenta recargar la página.');
      this.loading = false;
    });
    this.actualizarClientesSeleccionados();
  }

  actualizarClientesSeleccionados() {
    const nuevos: (ClienteParaOrden | null)[] = [];
    for (let i = 0; i < this.cantidadClientes; i++) {
      nuevos[i] = this.clientesSeleccionados[i] || null;
    }
    this.clientesSeleccionados = nuevos;
  }

  cargarMesa() {
    this.mesaService.getMesaById(this.mesaId).subscribe({
      next: (mesa) => { this.mesa = mesa; this.checkLoadingDone(); },
      error: error => {
        this.mesa = null;
        this.loadingError = apiErrorMessage(error, 'No se pudo cargar la información de la mesa. Intenta recargar la página.');
        this.loading = false;
        this.checkLoadingDone();
      }
    });
  }

  cargarProductos() {
    this.productoService.getProductos().subscribe({
      next: (productos) => {
        this.productos = productos;
        this.productosLoaded = true;
        this.checkLoadingDone();
      },
      error: (error) => { 
        this.productos = [];
        this.loadingError = apiErrorMessage(error, 'Error al cargar los productos. Intenta recargar la página.');
        this.loading = false;
      }
    });
  }

  buscarClientePorNombre(nombre: string) {
    if (!nombre || nombre.length < 3) {
      this.resultadosClientes = [];
      return;
    }
    this.userService.searchByName(nombre).subscribe({
      next: (clientes) => {
        this.resultadosClientes = clientes.filter(c => c.rol === 'cliente').map(c => ({
          id: c.id,
          nombre: c.nombre,
          usuario: c.username,
          contrasena: '',
          activo: true
        }));
        if (this.resultadosClientes.length === 1 && this.resultadosClientes[0].nombre.toLowerCase() === nombre.toLowerCase()) {
          this.seleccionarCliente(this.resultadosClientes[0]);
        }
      },
      error: () => {
        this.resultadosClientes = [];
        void this.mostrarToast('No se pudo consultar clientes. Reintente.', 'danger');
      }
    });
  }

  buscarClientePorPin(pin: string) {
    this.mensajePinNoEncontrado = '';
    this.resultadoPinCliente = '';
    this.clientePorPin = null;
    if (!pin || pin.length < 4) {
      this.resultadosClientes = [];
      return;
    }
    this.userService.searchByPin(pin).subscribe({
      next: (resultado) => {
        if (typeof resultado === 'string') {
          this.resultadoPinCliente = resultado;
          // Buscar el usuario real por pin para selección
          this.userService.findByPin(pin).subscribe({
            next: (user) => { this.clientePorPin = user; },
            error: () => { this.clientePorPin = null; }
          });
        } else {
          this.resultadoPinCliente = '';
          this.mensajePinNoEncontrado = 'No se encontró cliente con ese PIN';
        }
      },
      error: () => {
        this.resultadoPinCliente = '';
        this.mensajePinNoEncontrado = 'No se encontró cliente con ese PIN';
      }
    });
  }

  seleccionarCliente(cliente: UserDTO, origen: 'nombre' | 'pin' = 'nombre') {
    this.cliente = cliente;
    this.resultadosClientes = [];
    if (origen === 'nombre') {
      this.busquedaCliente = cliente.nombre;
      this.busquedaPin = '';
    } else {
      this.busquedaCliente = '';
      this.busquedaPin = cliente.pin ? `${cliente.pin} ${cliente.nombre}` : cliente.nombre;
    }
    this.mensajePinNoEncontrado = '';
  }

  limpiarClienteSeleccionado() {
    this.cliente = null;
    this.busquedaCliente = '';
    this.busquedaPin = '';
    this.mensajePinNoEncontrado = '';
    this.clientePorPin = null;
    this.resultadoPinCliente = '';
  }

  buscarProductoPorNombre(nombre: string) {
    if (!nombre || nombre.length < 2) {
      this.resultadosProductos = [];
      return;
    }
    this.resultadosProductos = this.productos.filter(p =>
      p.nombre.toLowerCase().includes(nombre.toLowerCase())
    );
  }

  agregarProducto(producto: Producto) {
    const existente = this.productosSeleccionados.find(p => p.producto.id === producto.id);
    if (existente) {
      existente.cantidad++;
    } else {
      this.productosSeleccionados.push({ producto, cantidad: 1 });
    }
    this.resultadosProductos = [];
    this.busquedaProducto = '';
  }

  quitarProducto(producto: Producto) {
    const idx = this.productosSeleccionados.findIndex(p => p.producto.id === producto.id);
    if (idx > -1) {
      if (this.productosSeleccionados[idx].cantidad > 1) {
        this.productosSeleccionados[idx].cantidad--;
      } else {
        this.productosSeleccionados.splice(idx, 1);
      }
    }
  }

  async abrirBusquedaCliente(indice: number) {
    this.blurActiveElement();
    const modal = await this.modalCtrl.create({
      component: ClienteBusquedaModalComponent,
    });
    await modal.present();

    const { data } = await modal.onWillDismiss();

    if (!data) {
      return; // Si el usuario cierra el modal sin seleccionar nada
    }

    if (data.cliente && data.cliente.metodoPago === 'efectivo') {
      this.clientesSeleccionados[indice] = {
        metodoPago: 'efectivo',
        nombre: 'EFECTIVO'
      };
      return;
    }
    if (data.cliente) {
      // Caso 2: El usuario seleccionó un cliente de tiquetera
      this.clientesSeleccionados[indice] = {
        id: data.cliente.id,
        nombre: data.cliente.nombre,
        pin: data.cliente.pin,
        metodoPago: 'tiquetera',
        tipo_comida_seleccion: undefined,
        comida_bandeja_id: undefined,
        comida_sopa_id: undefined,
        productosAdicionales: undefined
      };
    }
  }

  async abrirModalSeleccionComida(indice: number) {
    if (!this.clientesSeleccionados[indice]) {
      this.clientesSeleccionados[indice] = { metodoPago: 'efectivo', id: undefined };
    }
  
    const clienteActual = this.clientesSeleccionados[indice];
    
    let tipoComida: 'completo' | 'bandeja' | 'sopa' = 'completo';
    if(clienteActual?.tipo_comida_seleccion === 'bandeja') {
      tipoComida = 'bandeja';
    } else if (clienteActual?.tipo_comida_seleccion === 'sopa') {
      tipoComida = 'sopa';
    }
  
    const modal = await this.modalCtrl.create({
      component: ComidaSeleccionModalComponent,
      componentProps: {
        tipoComidaSeleccion: tipoComida,
        bandejaSeleccionadaId: clienteActual?.comida_bandeja_id,
        sopaSeleccionadaId: clienteActual?.comida_sopa_id,
        adicionalesSeleccionados: clienteActual?.productosAdicionales || []
      }
    });
  
    await modal.present();
  
    const { data } = await modal.onDidDismiss();
  
    if (data) {
      try {
        const clienteParaOrden = { ...this.clientesSeleccionados[indice]! };

        clienteParaOrden.tipo_comida_seleccion = data.tipoComida === 'completo' ? 'completo' : data.tipoComida === 'bandeja' ? 'bandeja' : 'sopa';
        clienteParaOrden.comida_bandeja_id = data.bandejaId;
        clienteParaOrden.comida_sopa_id = data.sopaId;
        clienteParaOrden.productosAdicionales = data.adicionales.map((p: any) => ({
          producto_id: String(p.producto_id),
          cantidad: p.cantidad
        }));

        const bandeja = data.bandejaId ? (await this.ordenesService.getComidaById(data.bandejaId).toPromise())?.nombre : null;
        const sopa = data.sopaId ? (await this.ordenesService.getComidaById(data.sopaId).toPromise())?.nombre : null;
        const adicionales = await Promise.all(data.adicionales.map(async (p: any) => {
          const prod = await this.productoService.getProductoById(p.producto_id).toPromise();
          return { nombre: prod?.nombre, cantidad: p.cantidad };
        }));

        clienteParaOrden.resumenComida = {
          bandeja: bandeja || null,
          sopa: sopa || null,
          adicionales: adicionales
        };
        this.clientesSeleccionados[indice] = clienteParaOrden;
      } catch (error) {
        await this.mostrarToast(apiErrorMessage(error, 'No se pudo cargar el detalle de la comida. Intente seleccionarla nuevamente.'), 'danger');
      }
    }
  }

  formatClienteInfo(cliente: ClienteParaOrden): string {
    if (!cliente) return "Seleccionar cliente";
    // Si el método de pago es efectivo
    if (cliente.metodoPago && cliente.metodoPago.toLowerCase() === 'efectivo') {
      return 'EFECTIVO';
    }
    // Si tiene pin y nombre
    if (cliente.pin && cliente.nombre) {
      return `${cliente.pin} ${cliente.nombre}`.toUpperCase();
    }
    // Si solo tiene nombre
    if (cliente.nombre) {
      return cliente.nombre.toUpperCase();
    }
    // Si solo tiene pin
    if (cliente.pin) {
      return cliente.pin.toUpperCase();
    }
    return 'CLIENTE SELECCIONADO';
  }

  limpiarCliente(indice: number) {
    this.clientesSeleccionados[indice] = null;
  }

  getOpcionesCantidadClientes(): number[] {
    const capacidad = this.mesa?.capacidad || 1;
    return Array.from({ length: capacidad }, (_, i) => i + 1);
  }

  puedeCrearOrden(): boolean {
    // Validar que mesa, mesero y estado estén cargados
    if (this.loading || this.loadingError || !this.productosLoaded || !this.mesa || !this.mesero || !this.estadoInicialId) {
      return false;
    }
    const clientesAsignados = this.clientesSeleccionados.filter(c => c !== null);
    if (this.submitting || clientesAsignados.length === 0 || clientesAsignados.length !== this.clientesSeleccionados.length) {
      return false;
    }
    // Todos los clientes que han sido asignados deben tener una selección de comida.
    return clientesAsignados.every(c => c && c.tipo_comida_seleccion);
  }

  createOrden() {
    if (this.submitting) return;
    this.blurActiveElement();

    if (!this.puedeCrearOrden() || !this.mesero?.id || !this.estadoInicialId) {
      this.mostrarToast('Faltan datos esenciales (Mesa, Mesero o Estado).', 'danger');
      return;
    }

    // Mapeo final y correcto de los datos de la UI al DTO que espera la API
    const clientesDto: ClienteOrdenDto[] = this.clientesSeleccionados.map(cliente => {
      if (!cliente) {
        throw new Error('Cliente nulo en la selección, esto no debería ocurrir si puedeCrearOrden funciona.');
      }
      
      const tipoComidaMap = { 'completo': 1, 'bandeja': 2, 'sopa': 3 };
      const tipoComidaId = tipoComidaMap[cliente.tipo_comida_seleccion || 'completo'] || 1;

      return {
        cliente_id: cliente.metodoPago === 'tiquetera' ? cliente.id : undefined,
        nombre_cliente_efectivo: cliente.metodoPago === 'efectivo' ? cliente.nombre || 'Cliente Efectivo' : undefined,
        tipo_comida_id: tipoComidaId,
        comida_bandeja_id: cliente.comida_bandeja_id ? Number(cliente.comida_bandeja_id) : undefined,
        comida_sopa_id: cliente.comida_sopa_id ? Number(cliente.comida_sopa_id) : undefined,
        productosAdicionales: (cliente.productosAdicionales || []).map((p: any) => ({
          producto_id: String(p.producto_id || p.producto_id),
          cantidad: p.cantidad
        }))
      };
    });

    // Construcción final del DTO de la orden con los nombres correctos
    const ordenDto: CreateOrdenDto = {
      mesaid: this.mesaId,
      meseroid: this.mesero.id,
      estadoid: this.estadoInicialId!,
      clientes: clientesDto,
    };

    // DEBUG: Mostrar los producto_id de los productos adicionales
    ordenDto.clientes.forEach((cliente, i) => {
      if (cliente.productosAdicionales && cliente.productosAdicionales.length > 0) {
        cliente.productosAdicionales.forEach((prod, j) => {
          console.log(`cliente[${i}].productosAdicionales[${j}].producto_id:`, prod.producto_id);
        });
      }
    });

    this.submitting = true;
    this.ordenesService.createOrden(ordenDto, this.mutation.keyFor(ordenDto)).subscribe({
      next: async (ordenCreada) => {
        if (ordenCreada.estadoSaga === 'COMPENSADA' || ordenCreada.estadoSaga === 'CANCELADA') {
          this.mutation.reset();
          this.submitting = false;
          await this.mostrarToast('El pago no se completo. La orden fue compensada y los tickets devueltos. Puede reintentar.', 'danger');
          return;
        }
        this.mutation.reset();
        await this.mostrarToast(ordenCreada.estadoSaga && ordenCreada.estadoSaga !== 'CONFIRMADA'
          ? `Orden #${ordenCreada.id} pendiente de confirmacion. Consulte pedidos antes de crear otra.`
          : `Orden #${ordenCreada.id} confirmada con pago registrado.`, 'success');
        this.submitting = false;
        this.cantidadClientes = 1;
        this.clientesSeleccionados = [null];
        this.router.navigate(['/mesero/mesas']);
      },
      error: (err) => {
        this.submitting = false;
        console.error('Error al crear la orden:', err);
        this.mostrarToast(apiErrorMessage(err), 'danger');
      }
    });
  }

  async mostrarToast(mensaje: string, color: string = 'primary') {
    const toast = await this.toastCtrl.create({
      message: mensaje,
      duration: 3000,
      color: color
    });
    toast.present();
  }

  volver() {
    this.blurActiveElement();
    this.router.navigate(['/mesero/mesas']);
  }

  private blurActiveElement() {
    const activeElement = document.activeElement as HTMLElement;
    if (activeElement && activeElement.blur) {
      activeElement.blur();
    }
  }

  private checkLoadingDone() {
    // Solo desactivar el loader cuando los tres datos estén listos o haya error
    if ((this.mesa && this.mesero && this.estadoInicialId && this.productosLoaded) || this.loadingError) {
      this.loading = false;
    }
  }
}
