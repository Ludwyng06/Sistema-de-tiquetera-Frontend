import { apiErrorMessage } from '../../services/api-feedback';
import { RestaurantSessionComponent } from '../restaurant-session.component';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TiqueteraService, Tiquetera } from '../../services/tiquetera.service';
import { AuthService } from '../../services/auth.service';
import { addIcons } from 'ionicons';
import { arrowBack, searchOutline, ticketOutline } from 'ionicons/icons';

@Component({
  selector: 'app-buscar-tiquetera',
  templateUrl: './buscar-tiquetera.component.html',
  styleUrls: ['./buscar-tiquetera.component.scss'],
  standalone: true,
  imports: [RestaurantSessionComponent, CommonModule, IonicModule, FormsModule]
})
export class BuscarTiqueteraComponent {
  busqueda: string = '';
  resultados: Tiquetera[] = [];
  buscando = false;
  errorMessage = '';
  busquedaRealizada = false;

  constructor(
    private tiqueteraService: TiqueteraService,
    private authService: AuthService,
    private router: Router,
    private toastController: ToastController
  ) {
    addIcons({ arrowBack, searchOutline, ticketOutline });
  }

  buscarTiquetera() {
    this.errorMessage = '';
    this.busquedaRealizada = false;
    if (!this.busqueda.trim()) {
      this.resultados = [];
      this.buscando = false;
      return;
    }
    
    this.buscando = true;
    
    this.tiqueteraService.buscarTiqueteras(this.busqueda.trim()).subscribe({
      next: (data) => {
        this.busquedaRealizada = true;
        this.resultados = data;
        this.buscando = false;
        
        if (data.length === 0) {
          this.presentToast('No se encontraron tiqueteras con ese criterio.', 'warning');
        } else {
          this.presentToast(
            `✅ Se ${data.length === 1 ? 'encontró 1 tiquetera' : `encontraron ${data.length} tiqueteras`} para "${this.busqueda}"`,
            'success'
          );
        }
      },
      error: (err) => {
        this.errorMessage = apiErrorMessage(err, 'Error al buscar tiqueteras. Intente de nuevo.');
        this.presentToast(this.errorMessage, 'danger');
        this.buscando = false;
      }
    });
  }

  buscarPorCliente(clienteId: string) {
    this.errorMessage = '';
    this.busquedaRealizada = false;
    this.buscando = true;
    
    this.tiqueteraService.getTiqueterasByCliente(clienteId).subscribe({
      next: (data) => {
        this.busquedaRealizada = true;
        this.resultados = data;
        this.buscando = false;
        
        if (data.length === 0) {
          this.presentToast('Este cliente no tiene tiqueteras activas.', 'warning');
        } else {
          this.presentToast(
            `✅ Cliente tiene ${data.length === 1 ? '1 tiquetera' : `${data.length} tiqueteras`}`,
            'success'
          );
        }
      },
      error: (err) => {
        this.errorMessage = apiErrorMessage(err, 'Error al buscar las tiqueteras del cliente.');
        this.presentToast(this.errorMessage, 'danger');
        this.buscando = false;
      }
    });
  }

  verDetalle(tiquetera: Tiquetera) {
    // Para mesero, mostrar información básica en un modal o toast
    this.presentToast(
      `Cliente: ${tiquetera.cliente?.nombre || 'No asignado'}\nSaldo: ${tiquetera.saldoDisponible} / ${tiquetera.total_asignado}\nEstado: ${tiquetera.estado}`,
      'primary'
    );
  }

  volver() {
    this.router.navigate(['/mesero']);
  }

  async presentToast(message: string, color: string = 'warning') {
    const toast = await this.toastController.create({
      message,
      duration: color === 'success' ? 2500 : 4000,
      color,
      position: 'top',
      buttons: color === 'success' ? [] : [
        {
          text: 'Cerrar',
          role: 'cancel'
        }
      ]
    });
    toast.present();
  }
}
