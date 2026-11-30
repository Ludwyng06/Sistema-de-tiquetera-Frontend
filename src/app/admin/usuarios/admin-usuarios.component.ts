import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { UsuarioService } from '../../services/usuario.service';
import { Usuario } from '../../interfaces/usuario.interface';
import { addIcons } from 'ionicons';
import { refresh, peopleOutline, personAdd, chevronForward, alertCircle } from 'ionicons/icons';

@Component({
  selector: 'app-admin-usuarios',
  templateUrl: './admin-usuarios.component.html',
  styleUrls: ['./admin-usuarios.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, FormsModule, IonicModule]
})
export class AdminUsuariosComponent implements OnInit {
  usuarios: Usuario[] = [];
  usuariosFiltrados: Usuario[] = [];
  searchTerm: string = '';
  loading = false;
  error: string | null = null;

  constructor(
    private usuarioService: UsuarioService,
    private router: Router
  ) {
    addIcons({ refresh, peopleOutline, personAdd, chevronForward, alertCircle });
  }

  ngOnInit() {
    this.cargarUsuarios();
  }

  cargarUsuarios() {
    this.loading = true;
    this.error = null;
    
    // Cargar solo usuarios con rol mesero y cajero
    this.usuarioService.getUsuariosMeseroCajero().subscribe({
      next: (usuarios) => {
        this.usuarios = usuarios;
        this.usuariosFiltrados = usuarios;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error al cargar usuarios:', error);
        this.error = 'No se pudieron cargar los usuarios';
        this.loading = false;
      }
    });
  }

  filterUsuarios() {
    if (!this.searchTerm.trim()) {
      this.usuariosFiltrados = this.usuarios;
      return;
    }

    const term = this.searchTerm.toLowerCase();
    this.usuariosFiltrados = this.usuarios.filter(usuario =>
      usuario.nombre.toLowerCase().includes(term) ||
      usuario.usuario.toLowerCase().includes(term) ||
      usuario.rol.toLowerCase().includes(term)
    );
  }

  getRolColor(rol: string): string {
    switch (rol) {
      case 'mesero':
        return 'success';
      case 'cajero':
        return 'warning';
      default:
        return 'medium';
    }
  }

  irADetalle(id: string) {
    this.router.navigate(['/admin/usuarios/detalle', id]);
  }

  crearUsuario() {
    this.router.navigate(['/admin/usuarios/crear']);
  }
} 