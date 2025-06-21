import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { AuthService, User } from '../../services/auth.service';
import { addIcons } from 'ionicons';
import { logOutOutline, restaurantOutline, listOutline, addCircleOutline, personOutline } from 'ionicons/icons';

@Component({
  selector: 'app-mesero-dashboard',
  templateUrl: './mesero-dashboard.component.html',
  styleUrls: ['./mesero-dashboard.component.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule]
})
export class MeseroDashboardComponent implements OnInit {
  currentUser: User | null = null;
  mesasAsignadas = 0;
  pedidosActivos = 0;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ logOutOutline, restaurantOutline, listOutline, addCircleOutline, personOutline });
  }

  ngOnInit() {
    this.loadDashboardData();
  }

  loadDashboardData() {
    // Llama aquí a todas las funciones que recargan los datos del dashboard de mesero
    // Por ejemplo:
    // this.cargarMesas();
    // this.cargarOrdenes();
    // this.cargarProductosMasVendidos();
  }

  doRefresh(event: any) {
    this.loadDashboardData();
    setTimeout(() => {
      event.target.complete();
    }, 800);
  }

  navigateTo(route: string) {
    this.router.navigate(['/mesero/' + route]);
  }

  async logout() {
    await this.authService.logout();
  }

  capitalizeName(nombre: string | undefined | null): string {
    if (!nombre || typeof nombre !== 'string') return '';
    return nombre.charAt(0).toUpperCase() + nombre.slice(1).toLowerCase();
  }
} 