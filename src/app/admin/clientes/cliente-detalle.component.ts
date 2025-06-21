import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { ActivatedRoute, Router } from '@angular/router';
import { Cliente } from './admin-clientes.component';
import { addIcons } from 'ionicons';
import { arrowBack, refresh, create } from 'ionicons/icons';

@Component({
  selector: 'app-cliente-detalle',
  templateUrl: './cliente-detalle.component.html',
  styleUrls: ['./cliente-detalle.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule]
})
export class ClienteDetalleComponent implements OnInit {
  cliente: Cliente | null = null;
  loading = true;
  error: string | null = null;
  clienteId: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router
  ) {
    addIcons({ arrowBack, refresh, create });
  }

  ngOnInit() {
    this.clienteId = this.route.snapshot.paramMap.get('id') || '';
    if (this.clienteId) {
      this.loadCliente();
    } else {
      this.error = 'ID de cliente no válido';
      this.loading = false;
    }
  }

  loadCliente() {
    this.loading = true;
    this.error = null;

    // Aquí iría la llamada a la API
    // this.clienteService.getClienteById(this.clienteId).subscribe(...)
    
    // Simulación con datos mock
    setTimeout(() => {
      const clientesMock = this.getClientesMock();
      this.cliente = clientesMock.find(c => c.id === this.clienteId) || null;
      
      if (this.cliente) {
        this.loading = false;
        console.log('Cliente cargado:', this.cliente);
      } else {
        this.error = 'Cliente no encontrado';
        this.loading = false;
      }
    }, 500);
  }

  getColorEstado(): string {
    if (!this.cliente) return 'medium';
    return this.cliente.activo ? 'success' : 'danger';
  }

  getEstadoTexto(): string {
    if (!this.cliente) return 'Desconocido';
    return this.cliente.activo ? 'Activo' : 'Inactivo';
  }

  getPorcentajeActividad(): number {
    if (!this.cliente || !this.cliente.tiqueterasActivas || !this.cliente.totalTiqueteras) {
      return 0;
    }
    return Math.round((this.cliente.tiqueterasActivas / this.cliente.totalTiqueteras) * 100);
  }

  getTiqueterasInactivas(): number {
    if (!this.cliente) return 0;
    return (this.cliente.totalTiqueteras || 0) - (this.cliente.tiqueterasActivas || 0);
  }

  editarCliente() {
    this.router.navigate(['/admin/clientes/editar', this.clienteId]);
  }

  verTiqueteras() {
    // Navegar a las tiqueteras del cliente
    this.router.navigate(['/admin/tiqueteras'], { 
      queryParams: { cliente: this.clienteId } 
    });
  }

  crearTiquetera() {
    // Navegar a crear tiquetera para este cliente
    this.router.navigate(['/admin/tiqueteras/crear'], { 
      queryParams: { cliente: this.clienteId } 
    });
  }

  volver() {
    this.router.navigate(['/admin/clientes']);
  }

  recargar() {
    this.loadCliente();
  }

  // Datos mock (solo como fallback, igual que el componente principal)
  getClientesMock(): Cliente[] {
    return [
      {
        id: '1',
        nombre: 'Juan Carlos Pérez',
        cedula: '12345678',
        usuario: 'juan.perez',
        pin: '1234',
        activo: true,
        createdAt: new Date('2024-01-15'),
        updatedAt: new Date('2024-01-15'),
        rol: 'cliente',
        totalTiqueteras: 3,
        tiqueterasActivas: 2
      },
      {
        id: '2',
        nombre: 'María Fernanda López',
        cedula: '87654321',
        usuario: 'maria.lopez',
        pin: '5678',
        activo: true,
        createdAt: new Date('2024-02-10'),
        updatedAt: new Date('2024-02-20'),
        rol: 'cliente',
        totalTiqueteras: 1,
        tiqueterasActivas: 1
      },
      {
        id: '3',
        nombre: 'Carlos Eduardo Martínez',
        cedula: '11223344',
        usuario: 'carlos.martinez',
        pin: '9012',
        activo: false,
        createdAt: new Date('2024-01-08'),
        updatedAt: new Date('2024-03-01'),
        rol: 'cliente',
        totalTiqueteras: 0,
        tiqueterasActivas: 0
      }
    ];
  }
} 