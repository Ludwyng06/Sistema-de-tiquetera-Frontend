import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, AlertController, ToastController, ModalController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { MesaService, Mesa } from '../../services/mesa.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-admin-mesas',
  templateUrl: './admin-mesas.component.html',
  styleUrls: ['./admin-mesas.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule]
})
export class AdminMesasComponent implements OnInit {
  mesas: Mesa[] = [];
  filteredMesas: Mesa[] = [];
  loading = true;
  filtroEstado: 'todas' | 'disponible' | 'ocupada' | 'reservada' = 'todas';
  filtroZona: string = '';
  zonas: string[] = [];

  constructor(
    private mesaService: MesaService,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private modalCtrl: ModalController,
    private router: Router
  ) { }

  ngOnInit() {
    this.loadMesas();
  }

  loadMesas() {
    this.loading = true;
    
    // En un entorno real, esta sería una llamada al API
    // Para desarrollo, usamos datos simulados
    this.mesas = this.mesaService.getMesasMock();
    
    // Extraer zonas únicas para el filtro
    this.zonas = [...new Set(this.mesas.map(mesa => mesa.zona))];
    
    this.applyFilters();
    this.loading = false;
  }

  applyFilters() {
    let mesas = [...this.mesas];
    
    // Filtrar por estado si no es 'todas'
    if (this.filtroEstado !== 'todas') {
      mesas = mesas.filter(mesa => mesa.estado === this.filtroEstado);
    }
    
    // Filtrar por zona si se seleccionó alguna
    if (this.filtroZona) {
      mesas = mesas.filter(mesa => mesa.zona === this.filtroZona);
    }
    
    // Ordenar por número
    mesas.sort((a, b) => a.numero - b.numero);
    
    this.filteredMesas = mesas;
  }

  resetFilters() {
    this.filtroEstado = 'todas';
    this.filtroZona = '';
    this.applyFilters();
  }

  async presentMesaForm(mesa?: Mesa) {
    const alert = await this.alertCtrl.create({
      header: mesa ? 'Editar Mesa' : 'Nueva Mesa',
      inputs: [
        {
          name: 'numero',
          type: 'number',
          placeholder: 'Número',
          value: mesa ? mesa.numero : ''
        },
        {
          name: 'capacidad',
          type: 'number',
          placeholder: 'Capacidad',
          value: mesa ? mesa.capacidad : ''
        },
        {
          name: 'zona',
          type: 'text',
          placeholder: 'Zona',
          value: mesa ? mesa.zona : ''
        }
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Guardar',
          handler: (data) => {
            if (!data.numero || !data.capacidad || !data.zona) {
              this.presentToast('Todos los campos son obligatorios', 'danger');
              return false;
            }
            
            if (mesa) {
              this.updateMesa(mesa.id, data);
            } else {
              this.createMesa(data);
            }
            return true;
          }
        }
      ]
    });

    await alert.present();
  }

  async createMesa(data: any) {
    // En un entorno real, esto sería una llamada al API
    const nuevaMesa: Omit<Mesa, 'id'> = {
      numero: parseInt(data.numero),
      capacidad: parseInt(data.capacidad),
      zona: data.zona,
      estado: 'disponible',
      activa: true
    };
    
    // Simulamos respuesta del API
    const id = Date.now().toString();
    const mesa: Mesa = {
      id,
      ...nuevaMesa
    };
    
    this.mesas.push(mesa);
    this.applyFilters();
    this.presentToast('Mesa creada correctamente', 'success');
  }

  async updateMesa(id: string, data: any) {
    // En un entorno real, esto sería una llamada al API
    const index = this.mesas.findIndex(m => m.id === id);
    if (index !== -1) {
      this.mesas[index] = {
        ...this.mesas[index],
        numero: parseInt(data.numero),
        capacidad: parseInt(data.capacidad),
        zona: data.zona
      };
      
      this.applyFilters();
      this.presentToast('Mesa actualizada correctamente', 'success');
    }
  }

  async confirmDeleteMesa(mesa: Mesa) {
    const alert = await this.alertCtrl.create({
      header: 'Confirmar eliminación',
      message: `¿Está seguro que desea eliminar la mesa ${mesa.numero}?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          handler: () => {
            this.deleteMesa(mesa.id);
          }
        }
      ]
    });

    await alert.present();
  }

  async deleteMesa(id: string) {
    // En un entorno real, esto sería una llamada al API
    const index = this.mesas.findIndex(m => m.id === id);
    if (index !== -1) {
      this.mesas.splice(index, 1);
      this.applyFilters();
      this.presentToast('Mesa eliminada correctamente', 'success');
    }
  }

  getEstadoColor(estado: string): string {
    switch (estado) {
      case 'disponible': return 'success';
      case 'ocupada': return 'danger';
      case 'reservada': return 'warning';
      default: return 'medium';
    }
  }

  async presentToast(message: string, color: string) {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2000,
      color,
      position: 'bottom'
    });
    
    await toast.present();
  }

  volver() {
    this.router.navigate(['/admin']);
  }
} 