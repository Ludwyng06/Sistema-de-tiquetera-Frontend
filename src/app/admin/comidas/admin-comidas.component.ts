import { AdminCopPipe } from '../admin-cop.pipe';
import { AdminSessionComponent } from '../admin-session.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, NavController } from '@ionic/angular';
import { ComidasService, Comida } from 'src/app/services/comidas.service';
import { addIcons } from 'ionicons';
import { refreshOutline, addOutline, closeOutline, createOutline, trashOutline, cardOutline, fastFoodOutline } from 'ionicons/icons';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin-comidas',
  templateUrl: './admin-comidas.component.html',
  styleUrls: ['./admin-comidas.component.scss'],
  standalone: true,
  imports: [AdminCopPipe, AdminSessionComponent, CommonModule, IonicModule, FormsModule]
})
export class AdminComidasComponent implements OnInit {
  comidas: Comida[] = [];
  comidasFiltradas: Comida[] = [];
  busqueda: string = '';
  loading = false;

  constructor(private comidasService: ComidasService, private router: Router, private navCtrl: NavController) {
    addIcons({ refreshOutline, addOutline, closeOutline, createOutline, trashOutline, cardOutline, fastFoodOutline });
  }

  ngOnInit() {
    this.cargarComidas();
  }

  cargarComidas() {
    this.loading = true;
    this.comidasService.getComidas().subscribe({
      next: (data) => {
        console.log('Comidas recibidas:', data);
        this.comidas = data;
        this.filtrarComidas();
        this.loading = false;
      },
      error: () => {
        this.comidas = [];
        this.comidasFiltradas = [];
        this.loading = false;
      }
    });
  }

  filtrarComidas() {
    const termino = this.busqueda.toLowerCase();
    this.comidasFiltradas = this.comidas.filter(comida => comida.nombre.toLowerCase().includes(termino));
  }

  refresh() {
    this.cargarComidas();
  }

  crearComida() {
    this.router.navigate(['/admin/comidas/crear']);
  }

  irAGestionTiposComida() {
    this.router.navigate(['/admin/tipos-comida']);
  }

  volver() {
    this.router.navigate(['/admin']);
  }

  verComida(comida: Comida) {
    this.router.navigate(['/admin/comidas', comida.id]);
  }
} 