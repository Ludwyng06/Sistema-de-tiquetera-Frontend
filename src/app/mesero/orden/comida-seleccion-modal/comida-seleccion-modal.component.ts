import { Component, Input, OnInit } from '@angular/core';
import { IonicModule, ModalController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { addIcons } from 'ionicons';
import { addCircleOutline, removeCircle } from 'ionicons/icons';

import { Orden, PedidoProducto } from '../../../interfaces/orden.interface';
import { OrdenesService } from '../../../services/ordenes.service';
import { Comida } from '../../../interfaces/comida.interface';
import { ProductoService } from '../../../services/producto.service';
import { Producto } from '../../../interfaces/producto.interface';
import { apiErrorMessage } from '../../../services/api-feedback';

@Component({
  selector: 'app-comida-seleccion-modal',
  templateUrl: './comida-seleccion-modal.component.html',
  styleUrls: ['./comida-seleccion-modal.component.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule]
})
export class ComidaSeleccionModalComponent implements OnInit {
  @Input() orden!: Orden;
  @Input() tipoComidaSeleccion: 'completo' | 'bandeja' | 'sopa' = 'completo';
  @Input() bandejaSeleccionadaId: string | null = null;
  @Input() sopaSeleccionadaId: string | null = null;
  @Input() adicionalesSeleccionados: { producto_id: string, cantidad: number }[] = [];

  tipoSeleccionado: 'completo' | 'bandeja' | 'sopa' = 'completo';
  bandejas: Comida[] = [];
  sopas: Comida[] = [];
  bandejaSeleccionada: string | null = null;
  sopaSeleccionada: string | null = null;
  
  productosAdicionales: Producto[] = [];
  productosAdicionalesFiltrados: Producto[] = [];
  productosSeleccionados = new Map<string, number>();
  productosSeleccionadosArray: { producto: Producto, cantidad: number }[] = [];
  busquedaAdicional = '';
  loading = true;
  errorMessage = '';

  constructor(
    private modalCtrl: ModalController,
    private ordenService: OrdenesService,
    private productoService: ProductoService
  ) {
    addIcons({ addCircleOutline, removeCircle });
  }

  ngOnInit() {
    this.poblarAdicionales();
  }

  private actualizarProductosSeleccionadosArray() {
    this.productosSeleccionadosArray = Array.from(this.productosSeleccionados.entries()).map(([id, cantidad]) => {
      const producto = this.productosAdicionales.find(p => p.id === id);
      return { producto: producto!, cantidad };
    }).filter(item => item.producto && item.cantidad > 0);
  }

  loadInitialData() {
    this.loading = true;
    this.errorMessage = '';
    forkJoin({
      bandejas: this.ordenService.getComidas('Bandeja'),
      sopas: this.ordenService.getComidas('Sopa'),
      productos: this.productoService.getProductos()
    }).subscribe({
      next: ({ bandejas, sopas, productos }) => {
        this.bandejas = bandejas;
        this.sopas = sopas;
        this.productosAdicionales = productos;
        this.productosAdicionalesFiltrados = productos;
        this.poblarSeleccion();
        this.loading = false;
      },
      error: error => {
        this.errorMessage = apiErrorMessage(error, 'No se pudo cargar el menú.');
        this.loading = false;
      }
    });
  }

  poblarAdicionales() {
    this.loadInitialData();
  }

  poblarSeleccion() {
    this.tipoSeleccionado = this.tipoComidaSeleccion;
    this.bandejaSeleccionada = this.bandejaSeleccionadaId;
    this.sopaSeleccionada = this.sopaSeleccionadaId;

    this.productosSeleccionados.clear();
    if (this.adicionalesSeleccionados) {
      this.adicionalesSeleccionados.forEach(p => {
        this.productosSeleccionados.set(p.producto_id, p.cantidad);
      });
    }
    this.actualizarProductosSeleccionadosArray();
  }

  filtrarAdicionales() {
    let productosFiltrados = this.productosAdicionales;

    if (this.busquedaAdicional.trim() !== '') {
      productosFiltrados = productosFiltrados.filter(producto =>
        producto.nombre.toLowerCase().includes(this.busquedaAdicional.toLowerCase())
      );
    }
    
    this.productosAdicionalesFiltrados = productosFiltrados;
  }

  onSegmentChange(event: any) {
    this.tipoComidaSeleccion = event.detail.value;
    if (this.tipoComidaSeleccion === 'bandeja') {
      this.sopaSeleccionadaId = null;
    } else if (this.tipoComidaSeleccion === 'sopa') {
      this.bandejaSeleccionadaId = null;
    }
  }

  agregarAdicional(producto: Producto) {
    const cantidadActual = this.productosSeleccionados.get(producto.id) || 0;
    this.productosSeleccionados.set(producto.id, cantidadActual + 1);
    this.actualizarProductosSeleccionadosArray();
  }

  disminuirAdicional(producto: Producto) {
    const cantidadActual = this.productosSeleccionados.get(producto.id) || 0;
    if (cantidadActual > 1) {
      this.productosSeleccionados.set(producto.id, cantidadActual - 1);
    } else if (cantidadActual === 1) {
      this.productosSeleccionados.delete(producto.id);
    }
    this.actualizarProductosSeleccionadosArray();
  }

  getCantidadSeleccionada(productoId: string): number {
    return this.productosSeleccionados.get(productoId) || 0;
  }

  cancelar() {
    return this.modalCtrl.dismiss(null, 'cancel');
  }

  guardar() {
    if (!this.puedeGuardar()) return;
    const adicionales = Array.from(this.productosSeleccionados.entries()).map(([productoId, cantidad]) => ({ producto_id: productoId, cantidad }));

    const resultado = {
      tipoComida: this.tipoComidaSeleccion,
      bandejaId: this.tipoComidaSeleccion === 'sopa' ? null : this.bandejaSeleccionadaId,
      sopaId: this.tipoComidaSeleccion === 'bandeja' ? null : this.sopaSeleccionadaId,
      adicionales: adicionales
    };

    this.modalCtrl.dismiss(resultado);
  }

  puedeGuardar(): boolean {
    return !this.loading && !this.errorMessage
      && (this.tipoComidaSeleccion === 'sopa' || !!this.bandejaSeleccionadaId)
      && (this.tipoComidaSeleccion === 'bandeja' || !!this.sopaSeleccionadaId);
  }
}
