import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TiqueteraService, Tiquetera } from '../../services/tiquetera.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-buscar-tiquetera',
  templateUrl: './buscar-tiquetera.component.html',
  styleUrls: ['./buscar-tiquetera.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule]
})
export class BuscarTiqueteraComponent implements OnInit {
  busqueda: string = '';
  resultados: Tiquetera[] = [];
  buscando = false;

  constructor(
    private tiqueteraService: TiqueteraService,
    private authService: AuthService,
    private router: Router,
    private toastController: ToastController
  ) { }

  ngOnInit() {
    // En un entorno real, podríamos cargar los clientes recientes del cajero
  }

  buscarTiquetera() {
    if (!this.busqueda.trim()) {
      this.resultados = [];
      this.buscando = false;
      return;
    }
    
    this.buscando = true;
    
    this.tiqueteraService.buscarTiqueteras(this.busqueda.trim()).subscribe({
      next: (data) => {
        this.resultados = data;
        if (data.length === 0) {
          this.presentToast('No se encontraron tiqueteras con ese criterio.');
        }
        this.buscando = false;
      },
      error: (err) => {
        this.presentToast('Error al buscar tiqueteras. Intente de nuevo.');
        this.buscando = false;
      }
    });
  }

  buscarPorCliente(clienteId: string) {
    this.buscando = true;
    
    this.tiqueteraService.getTiqueterasByCliente(clienteId).subscribe({
      next: (data) => {
        this.resultados = data;
        if (data.length === 0) {
          this.presentToast('Este cliente no tiene tiqueteras activas.');
        }
        this.buscando = false;
      },
      error: (err) => {
        this.presentToast('Error al buscar las tiqueteras del cliente.');
        this.buscando = false;
      }
    });
  }

  verDetalle(id: string) {
    this.router.navigate(['/cajero/tiquetera', id]);
  }

  volver() {
    this.router.navigate(['/cajero']);
  }

  async presentToast(message: string, color: string = 'warning') {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      color,
      position: 'top'
    });
    toast.present();
  }
} 