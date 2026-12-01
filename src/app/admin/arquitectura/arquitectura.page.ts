import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'app-arquitectura',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './arquitectura.page.html',
  styleUrls: ['./arquitectura.page.scss']
})
export class ArquitecturaPage {
  readonly c4Views = [
    {
      id: 'contexto', label: 'Nivel 1 Contexto', title: 'Contexto del sistema', file: '01-contexto.svg',
      description: 'Los cuatro roles usan el mismo sistema, con permisos diferentes. PostgreSQL, Redis y RabbitMQ son infraestructura interna; no se identificaron sistemas de negocio externos en estos flujos.'
    },
    {
      id: 'contenedores', label: 'Nivel 2 Contenedores', title: 'Contenedores de Tiquetera', file: '02-contenedores.svg',
      description: 'La SPA Ionic/Angular se inicia aparte del Compose y se comunica con el gateway por HTTP/JSON y SSE para los eventos del panel admin. La vista muestra los servicios, sus réplicas y la infraestructura interna; HTTPS requiere terminación TLS adicional, ausente en este Compose.'
    },
    {
      id: 'tiqueteras', label: 'Nivel 3 Tiqueteras', title: 'Componentes de Tiqueteras', file: '03-tiqueteras.svg',
      description: 'Preflight, lookup y actualización son responsabilidades y métodos del mismo TiqueterasService, no servicios desplegados adicionales. El controlador público y el interno comparten ese servicio; las tres réplicas comparten db_tiqueteras y Redis.'
    },
    {
      id: 'ordenes', label: 'Nivel 3 Órdenes', title: 'Componentes de Órdenes y su worker', file: '04-ordenes.svg',
      description: 'Admisión y saga son responsabilidades de OrdenesService; el outbox es una entidad, no un proceso independiente. KitchenService publica y consume en ordenes-cocina, por lo que se muestran dos límites de contenedor aunque su código pertenece a apps/ordenes.'
    }
  ];
  selectedC4 = this.c4Views[1];
  c4ViewerOpen = false;
  c4Zoom = 1;
  c4PanX = 0;
  c4PanY = 0;
  private c4Pointer: { id: number; x: number; y: number } | null = null;

  get c4Source(): string { return `assets/c4/${this.selectedC4.file}`; }

  get c4Transform(): string {
    return `translate(${this.c4PanX}px, ${this.c4PanY}px) scale(${this.c4Zoom})`;
  }

  selectC4(id: unknown): void {
    const view = this.c4Views.find(candidate => candidate.id === id);
    if (view) this.selectedC4 = view;
    this.fitC4();
  }

  fitC4(): void {
    this.c4Zoom = 1;
    this.c4PanX = 0;
    this.c4PanY = 0;
    this.c4Pointer = null;
  }

  zoomC4(factor: number, pivotX = 0, pivotY = 0): void {
    const zoom = Math.max(1, Math.min(8, this.c4Zoom * factor));
    const ratio = zoom / this.c4Zoom;
    this.c4PanX = pivotX - (pivotX - this.c4PanX) * ratio;
    this.c4PanY = pivotY - (pivotY - this.c4PanY) * ratio;
    this.c4Zoom = zoom;
    if (zoom === 1) this.fitC4();
  }

  wheelC4(event: WheelEvent): void {
    event.preventDefault();
    const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.zoomC4(event.deltaY < 0 ? 1.15 : 1 / 1.15,
      event.clientX - bounds.left - bounds.width / 2, event.clientY - bounds.top - bounds.height / 2);
  }

  startC4Pan(event: PointerEvent): void {
    if (event.button !== 0 || this.c4Pointer) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.c4Pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  moveC4Pan(event: PointerEvent): void {
    if (this.c4Pointer?.id !== event.pointerId) return;
    this.c4PanX += event.clientX - this.c4Pointer.x;
    this.c4PanY += event.clientY - this.c4Pointer.y;
    this.c4Pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  endC4Pan(event: PointerEvent): void {
    if (this.c4Pointer?.id !== event.pointerId) return;
    const viewport = event.currentTarget as HTMLElement;
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    this.c4Pointer = null;
  }

  constructor() {
    inject(DestroyRef).onDestroy(() => this.ionViewWillLeave());
  }

  ionViewWillLeave(): void {
    this.c4ViewerOpen = false;
    this.fitC4();
  }
}
