import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { OrdenesService } from 'src/app/services/ordenes.service';
import { Orden } from 'src/app/interfaces/orden.interface';
import { apiErrorMessage } from '../../services/api-feedback';

// Componente para gestión de órdenes en el módulo de cajero
@Component({
  selector: 'app-ordenes',
  templateUrl: './ordenes.component.html',
  styleUrls: ['./ordenes.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class OrdenesComponent implements OnInit {
  ordenes: Orden[] = [];
  isLoading = true;
  errorMessage = '';

  constructor(private router: Router, private ordenesService: OrdenesService) { }

  ngOnInit() {
    this.cargarOrdenes();
  }

  cargarOrdenes() {
    this.isLoading = true;
    this.errorMessage = '';
    this.ordenesService.getOrdenes().subscribe({
      next: (data) => {
        this.ordenes = data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = apiErrorMessage(err, 'No se pudieron cargar las órdenes.');
        this.isLoading = false;
        // Opcional: mostrar toast de error
      }
    });
  }

  verDetalle(ordenId: string) {
    this.router.navigate(['/cajero/orden-detalle', ordenId]);
  }

  volver() {
    this.router.navigate(['/cajero']);
  }
}
