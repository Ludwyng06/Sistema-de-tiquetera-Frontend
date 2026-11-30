import { AdminCopPipe } from '../admin-cop.pipe';
import { AdminSessionComponent } from '../admin-session.component';
import { apiErrorMessage } from '../../services/api-feedback';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TiqueteraService, Tiquetera } from '../../services/tiquetera.service';
import { addIcons } from 'ionicons';
import { eye, create, add, search, close } from 'ionicons/icons';

@Component({
  selector: 'app-admin-tiqueteras',
  templateUrl: './admin-tiqueteras.component.html',
  styleUrls: ['./admin-tiqueteras.component.scss'],
  standalone: true,
  imports: [AdminCopPipe, AdminSessionComponent, CommonModule, IonicModule, FormsModule]
})
export class AdminTiqueterasComponent implements OnInit {
  tiqueteras: Tiquetera[] = [];
  tiqueterasFiltradas: Tiquetera[] = [];
  loading = true;
  error: string | null = null;
  searchTerm: string = '';

  constructor(
    private tiqueteraService: TiqueteraService,
    private router: Router
  ) { 
    addIcons({ eye, create, add, search, close });
  }

  ngOnInit() {
    this.loadTiqueteras();
  }

  loadTiqueteras() {
    this.loading = true;
    this.error = null;
    
    this.tiqueteraService.getTiqueteras().subscribe({
      next: (tiqueteras) => {
        this.tiqueteras = tiqueteras;
        this.onSearchChange();
        this.loading = false;
        console.log('Tiqueteras cargadas:', tiqueteras);
      },
      error: (error) => {
        console.error('Error al cargar tiqueteras:', error);
        this.error = apiErrorMessage(error, 'Error al cargar las tiqueteras');
        this.loading = false;
        this.tiqueteras = [];
        this.tiqueterasFiltradas = [];
      }
    });
  }

  // Función de búsqueda por nombre del cliente
  onSearchChange() {
    if (!this.searchTerm.trim()) {
      this.tiqueterasFiltradas = [...this.tiqueteras];
    } else {
      const searchLower = this.searchTerm.toLowerCase().trim();
      this.tiqueterasFiltradas = this.tiqueteras.filter(tiquetera => 
        tiquetera.cliente?.nombre?.toLowerCase().includes(searchLower)
      );
    }
  }

  // Limpiar búsqueda
  clearSearch() {
    this.searchTerm = '';
    this.tiqueterasFiltradas = [...this.tiqueteras];
  }

  // Métodos para las estadísticas (usando datos filtrados)
  getTotalTiqueteras(): number {
    return this.tiqueterasFiltradas.length;
  }

  getTiqueterasActivas(): number {
    return this.tiqueterasFiltradas.filter(t => t.estado === 'activa').length;
  }

  getTotalTicketsDisponibles(): number {
    return this.tiqueterasFiltradas.reduce((sum, t) => sum + (t.saldoDisponible || 0), 0);
  }

  getTotalTicketsUsados(): number {
    return this.tiqueterasFiltradas.reduce((sum, t) => sum + (t.usados || 0), 0);
  }

  // Método para calcular porcentaje de uso
  getPorcentajeDisponible(tiquetera: Tiquetera): number {
    if (!tiquetera.saldoInicial || tiquetera.saldoInicial === 0) {
      return 0;
    }
    return Math.round((tiquetera.saldoDisponible / tiquetera.saldoInicial) * 100);
  }

  verDetalle(id: string) {
    this.router.navigate(['/admin/tiqueteras/detalle', id]);
  }

  editarTiquetera(id: string) {
    this.router.navigate(['/admin/tiqueteras/editar', id]);
  }

  crearTiquetera() {
    this.router.navigate(['/admin/tiqueteras/crear']);
  }

  volver() {
    this.router.navigate(['/admin']);
  }

  recargar() {
    this.loadTiqueteras();
  }
} 