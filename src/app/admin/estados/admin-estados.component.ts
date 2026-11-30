import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { EstadoService } from '../../services/estado.service';
import { Estado } from '../../interfaces/estado.interface';
import { addIcons } from 'ionicons';
import { refresh, listOutline, add, chevronForward, alertCircle } from 'ionicons/icons';

@Component({
  selector: 'app-admin-estados',
  templateUrl: './admin-estados.component.html',
  styleUrls: ['./admin-estados.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, FormsModule, IonicModule]
})
export class AdminEstadosComponent implements OnInit {
  estados: Estado[] = [];
  estadosFiltrados: Estado[] = [];
  searchTerm: string = '';
  loading = false;
  error: string | null = null;

  constructor(
    private estadoService: EstadoService,
    private router: Router
  ) {
    addIcons({ refresh, listOutline, add, chevronForward, alertCircle });
  }

  ngOnInit() {
    this.cargarEstados();
  }

  cargarEstados() {
    this.loading = true;
    this.error = null;
    
    this.estadoService.getEstados().subscribe({
      next: (estados) => {
        this.estados = estados;
        this.estadosFiltrados = estados;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error al cargar estados:', error);
        this.error = 'No se pudieron cargar los estados';
        this.loading = false;
      }
    });
  }

  filterEstados() {
    if (!this.searchTerm.trim()) {
      this.estadosFiltrados = this.estados;
      return;
    }

    const term = this.searchTerm.toLowerCase();
    this.estadosFiltrados = this.estados.filter(estado =>
      estado.nombre.toLowerCase().includes(term) ||
      (estado.descripcion && estado.descripcion.toLowerCase().includes(term))
    );
  }

  irADetalle(id: string) {
    this.router.navigate(['/admin/estados/detalle', id]);
  }

  crearEstado() {
    this.router.navigate(['/admin/estados/crear']);
  }
} 