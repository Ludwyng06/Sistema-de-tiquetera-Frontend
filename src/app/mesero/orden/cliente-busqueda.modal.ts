import { Component, DestroyRef, Input, OnDestroy, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ModalController } from '@ionic/angular';
import { UserService, UserDTO } from '../../services/users.service';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { apiErrorMessage } from '../../services/api-feedback';

@Component({
  selector: 'app-cliente-busqueda-modal',
  template: `
    <ion-header class="rt-header">
      <ion-toolbar>
        <ion-title>Tiquetera</ion-title>
        <ion-buttons slot="end">
          <ion-button class="rt-btn rt-btn--ghost" aria-label="Cerrar búsqueda de cliente" (click)="cerrar()">
            <ion-icon name="close"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="rt-page">
      <h2 class="rt-title">Asignar cliente</h2>
      <p>Busca una tiquetera o elige el pago en efectivo.</p>
      <ion-item>
        <ion-label position="floating">Nombre completo</ion-label>
        <ion-input [(ngModel)]="busquedaNombre" (ionInput)="onNombreInput($event)"></ion-input>
      </ion-item>
      <ion-item>
        <ion-label position="floating">PIN</ion-label>
        <ion-input [(ngModel)]="busquedaPin" (ionInput)="onPinInput($event)"></ion-input>
      </ion-item>
      <ion-list class="rt-table" *ngIf="resultados.length > 0">
        <ion-item *ngFor="let cliente of resultados" (click)="seleccionar(cliente)" button>
          <ion-label>{{ cliente.pin ? cliente.pin + ' ' : '' }}{{ cliente.nombre }}</ion-label>
        </ion-item>
      </ion-list>
      <ion-item *ngIf="mensajeError" role="alert">
        <ion-label color="danger">{{ mensajeError }}</ion-label>
      </ion-item>
      <div class="ion-padding-top ion-text-center">
        <ion-button class="rt-btn rt-btn--primary" expand="block" color="primary" (click)="seleccionarEfectivo()">Continuar con efectivo</ion-button>
      </div>
      </div>
    </ion-content>
  `,
  standalone: true,
  styleUrls: ['./cliente-busqueda.modal.scss'],
  imports: [IonicModule, CommonModule, FormsModule]
})
export class ClienteBusquedaModalComponent implements OnDestroy {
  private readonly destroyRef = inject(DestroyRef);
  @Input() indice: number = 0;
  busquedaNombre: string = '';
  busquedaPin: string = '';
  resultados: UserDTO[] = [];
  mensajeError: string = '';
  private nombreSearchTimeout?: ReturnType<typeof setTimeout>;
  private pinSearchTimeout?: ReturnType<typeof setTimeout>;

  constructor(private modalCtrl: ModalController, private userService: UserService) {}

  ngOnDestroy() {
    clearTimeout(this.nombreSearchTimeout);
    clearTimeout(this.pinSearchTimeout);
  }

  private blurActiveElement() {
    const activeElement = document.activeElement as HTMLElement;
    if (activeElement && activeElement.blur) {
      activeElement.blur();
    }
  }

  onNombreInput(event: any) {
    clearTimeout(this.nombreSearchTimeout);
    this.nombreSearchTimeout = setTimeout(() => {
      this.buscarPorNombre();
    }, 300);
  }

  onPinInput(event: any) {
    clearTimeout(this.pinSearchTimeout);
    this.pinSearchTimeout = setTimeout(() => {
      this.buscarPorPin();
    }, 300);
  }

  cerrar() {
    this.blurActiveElement();
    this.modalCtrl.dismiss();
  }

  buscarPorNombre() {
    this.mensajeError = '';
    if (!this.busquedaNombre || this.busquedaNombre.length < 3) {
      this.resultados = [];
      return;
    }
    this.userService.searchByName(this.busquedaNombre).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (clientes) => {
        this.resultados = clientes.filter(c => c.rol === 'cliente').map(c => ({
          id: c.id,
          nombre: c.nombre,
          usuario: c.username || '',
          contrasena: '',
          cedula: '',
          pin: c.pin || '',
          activo: true
        }));
        if (this.resultados.length === 0) {
          this.mensajeError = 'No se encontraron clientes con ese nombre';
        }
      },
      error: (error) => {
        this.resultados = [];
        this.mensajeError = apiErrorMessage(error, 'No se pudo buscar el cliente. Intenta de nuevo.');
      }
    });
  }

  buscarPorPin() {
    this.mensajeError = '';
    if (!this.busquedaPin || this.busquedaPin.length < 4) {
      this.resultados = [];
      return;
    }
    this.userService.findByPin(this.busquedaPin).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (cliente) => {
        this.resultados = cliente ? [cliente] : [];
        if (!cliente) {
          this.mensajeError = 'No se encontró cliente con ese PIN';
        }
      },
      error: (error) => {
        this.resultados = [];
        this.mensajeError = apiErrorMessage(error, 'No se pudo buscar el cliente. Intenta de nuevo.');
      }
    });
  }

  seleccionar(cliente: UserDTO) {
    this.blurActiveElement();
    this.modalCtrl.dismiss({ cliente: { ...cliente, metodoPago: 'tiquetera' }, indice: this.indice });
  }

  seleccionarEfectivo() {
    this.blurActiveElement();
    this.modalCtrl.dismiss({ cliente: { metodoPago: 'efectivo' }, indice: this.indice });
  }
}
