import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, NavController } from '@ionic/angular';
import { ComidasService, TipoComida } from 'src/app/services/comidas.service';
import { addIcons } from 'ionicons';
import { refreshOutline, addOutline, closeOutline, createOutline, trashOutline } from 'ionicons/icons';
import { Router } from '@angular/router';

@Component({
  selector: 'app-admin-tipos-comida',
  templateUrl: './admin-tipos-comida.component.html',
  styleUrls: ['./admin-tipos-comida.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, IonicModule]
})
export class AdminTiposComidaComponent implements OnInit {
  tiposComida: TipoComida[] = [];
  loading = false;

  constructor(private comidasService: ComidasService, private navCtrl: NavController, private router: Router) {
    addIcons({ refreshOutline, addOutline, closeOutline, createOutline, trashOutline });
  }

  ngOnInit() {
    this.cargarTiposComida();
  }

  cargarTiposComida() {
    this.loading = true;
    this.comidasService.getTiposComida().subscribe({
      next: (data) => {
        this.tiposComida = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error al cargar tipos de comida:', error);
        this.tiposComida = [];
        this.loading = false;
      }
    });
  }

  refresh() {
    this.cargarTiposComida();
  }

  crearTipoComida() {
    this.router.navigate(['/admin/tipos-comida/crear']);
  }

  verTipoComida(tipo: TipoComida) {
    this.router.navigate(['/admin/tipos-comida', tipo.id]);
  }

  editarTipoComida(tipo: TipoComida) {
    alert('Funcionalidad para editar tipo de comida (por implementar): ' + tipo.nombre);
  }

  eliminarTipoComida(tipo: TipoComida) {
    alert('Funcionalidad para eliminar tipo de comida (por implementar): ' + tipo.nombre);
  }

  volver() {
    this.router.navigate(['/admin/comidas']);
  }
} 