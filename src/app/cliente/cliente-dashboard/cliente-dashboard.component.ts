import { apiErrorMessage } from '../../services/api-feedback';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { TiqueteraService, Tiquetera } from '../../services/tiquetera.service';
import { finalize } from 'rxjs/operators';
import { addIcons } from 'ionicons';
import { personCircleOutline, optionsOutline, calendarOutline, walletOutline, cardOutline, timeOutline, chevronForwardOutline, chevronDownCircleOutline, bulbOutline } from 'ionicons/icons';

@Component({
  selector: 'app-cliente-dashboard',
  templateUrl: './cliente-dashboard.component.html',
  styleUrls: ['./cliente-dashboard.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class ClienteDashboardComponent implements OnInit {
  currentUser: User | null = null;
  tiqueteras: Tiquetera[] = [];
  loading = true;
  errorMessage = '';

  ultimaCompra: Date | null = null;
  proximaExpiracion: Date | null = null;

  constructor(
    private authService: AuthService,
    private tiqueteraService: TiqueteraService,
    private router: Router,
    private toastCtrl: ToastController
  ) {
    addIcons({
      personCircleOutline,
      optionsOutline,
      calendarOutline,
      walletOutline,
      cardOutline,
      timeOutline,
      chevronForwardOutline,
      chevronDownCircleOutline,
      bulbOutline
    });
  }

  ngOnInit() {
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.currentUser = this.authService.getCurrentUser();
    this.loadTiqueteras();
  }

  loadTiqueteras() {
    this.loading = true;
    this.errorMessage = '';
    if (!this.currentUser?.id) {
      this.tiqueteras = [];
      this.calcularInfoContextual();
      this.errorMessage = 'No se pudo obtener la sesion. Inicie sesion nuevamente.';
      this.loading = false;
      return;
    }

    this.tiqueteraService.getTiqueterasByCliente(this.currentUser.id)
      .pipe(finalize(() => this.loading = false))
      .subscribe({
        next: (tiqueteras) => {
          console.log('=== DEBUG DASHBOARD: Tiqueteras recibidas ===', tiqueteras);
          this.tiqueteras = tiqueteras;
          this.calcularInfoContextual();
        },
        error: (error) => {
          console.error('Error al cargar tiqueteras:', error);
          this.tiqueteras = [];
          this.calcularInfoContextual();
          this.errorMessage = apiErrorMessage(error, 'Error al cargar las tiqueteras');
        }
      });
  }

  calcularInfoContextual() {
    // Última compra: la fecha más reciente de las tiqueteras (usando fechaCreacion)
    const fechasCompra = this.tiqueteras
      .map(t => t.fechaCreacion ? new Date(t.fechaCreacion) : null)
      .filter(f => !!f) as Date[];
    this.ultimaCompra = fechasCompra.length > 0 ? new Date(Math.max(...fechasCompra.map(f => f.getTime()))) : null;

    // Próxima expiración: la fecha de expiración más próxima de las tiqueteras activas
    const expiraciones = this.tiqueteras
      .filter(t => t.estado === 'activa' && t.fechaVencimiento)
      .map(t => t.fechaVencimiento ? new Date(t.fechaVencimiento) : null)
      .filter(f => !!f) as Date[];
    this.proximaExpiracion = expiraciones.length > 0 ? new Date(Math.min(...expiraciones.map(f => f.getTime()))) : null;
  }

  async verRecomendacion() {
    const mensaje = this.proximaExpiracion
      ? `Recarga tu tiquetera antes del ${this.proximaExpiracion.toLocaleDateString('es-ES')}`
      : '¡Aprovecha y recarga tu tiquetera para no quedarte sin tickets!';
    const toast = await this.toastCtrl.create({
      message: mensaje,
      duration: 3500,
      color: 'primary'
    });
    toast.present();
  }

  verDetalleTiquetera(id: string) {
    this.router.navigate(['/cliente/tiquetera', id]);
  }

  verHistorialTickets() {
    this.router.navigate(['/cliente/historial']);
  }

  async logout() {
    await this.authService.logout();
  }

  formatUserName(fullName: string | undefined | null): string {
    if (!fullName) return '';
    const parts = fullName.toLowerCase().split(' ');
    const firstName = parts[0] || '';
    const lastName = parts.length > 1 ? parts[1] : '';

    const formattedFirstName = firstName.charAt(0).toUpperCase() + firstName.slice(1);
    const formattedLastName = lastName.charAt(0).toUpperCase() + lastName.slice(1);

    return `${formattedFirstName} ${formattedLastName}`.trim();
  }

  getNombreTiquetera(tiquetera: Tiquetera, index: number): string {
    // Si solo hay una tiquetera, mostrar "Mi Tiquetera"
    if (this.tiqueteras.length === 1) {
      return 'Mi Tiquetera';
    }

    // Si hay múltiples, usar la fecha de creación para crear un nombre descriptivo
    if (tiquetera.fechaCreacion) {
      const fecha = new Date(tiquetera.fechaCreacion);
      const mes = fecha.toLocaleString('es-ES', { month: 'long' });
      const año = fecha.getFullYear();
      return `Tiquetera ${mes} ${año}`;
    }

    // Fallback: usar número secuencial
    return `Tiquetera ${index + 1}`;
  }

  doRefresh(event: any) {
    this.loadDashboardData();
    setTimeout(() => {
      event.target.complete();
    }, 800);
  }
} 