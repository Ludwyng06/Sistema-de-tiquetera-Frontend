import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { AuthService, User } from '../../services/auth.service';

@Component({
  selector: 'app-mesero-dashboard',
  templateUrl: './mesero-dashboard.component.html',
  styleUrls: ['./mesero-dashboard.component.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule]
})
export class MeseroDashboardComponent implements OnInit {
  currentUser: User | null = null;
  menuItems = [
    { title: 'Mesas', icon: 'restaurant', route: '/mesero/mesas' },
    { title: 'Pedidos Activos', icon: 'list', route: '/mesero/pedidos' },
    { title: 'Nuevo Pedido', icon: 'add-circle', route: '/mesero/nuevo-pedido' },
    { title: 'Mi Perfil', icon: 'person', route: '/mesero/perfil' }
  ];

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
  }

  navigateTo(route: string) {
    this.router.navigateByUrl(route);
  }

  async logout() {
    await this.authService.logout();
  }
} 