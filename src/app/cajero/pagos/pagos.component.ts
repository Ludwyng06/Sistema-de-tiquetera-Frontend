import { RestaurantSessionComponent } from '../../mesero/restaurant-session.component';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';

// Componente para gestión de pagos en el módulo de cajero
@Component({
  selector: 'app-pagos',
  templateUrl: './pagos.component.html',
  styleUrls: ['./pagos.component.scss'],
  standalone: true,
  imports: [RestaurantSessionComponent, CommonModule, IonicModule]
})
export class PagosComponent {
  constructor(private router: Router) { }

  volver() {
    this.router.navigate(['/cajero']);
  }
}
