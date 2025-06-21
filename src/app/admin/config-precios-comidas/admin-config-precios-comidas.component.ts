import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { ConfigPreciosComidasService, ConfigPreciosComidas } from '../../services/config-precios-comidas.service';

@Component({
  selector: 'app-admin-config-precios-comidas',
  templateUrl: './admin-config-precios-comidas.component.html',
  styleUrls: ['./admin-config-precios-comidas.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule]
})
export class AdminConfigPreciosComidasComponent implements OnInit {
  config: ConfigPreciosComidas = {
    id: 0,
    precio_completo: 0,
    porcentaje_bandeja: 0,
    porcentaje_sopa: 0,
    actualizado_en: ''
  };
  precioBandeja: number = 0;
  precioSopa: number = 0;
  precioCompletoFormateado: string = '$ 0';
  porcentajeBandejaFormateado: string = '% 0';
  porcentajeSopaFormateado: string = '% 0';

  constructor(
    private configService: ConfigPreciosComidasService,
    private router: Router
  ) {}

  ngOnInit() {
    this.configService.getConfig().subscribe(cfg => {
      this.config = cfg;
      this.precioCompletoFormateado = '$ ' + (cfg.precio_completo ? Number(cfg.precio_completo).toLocaleString('es-CO') : '0');
      this.porcentajeBandejaFormateado = '% ' + (cfg.porcentaje_bandeja ? Math.round(cfg.porcentaje_bandeja).toString() : '0');
      this.porcentajeSopaFormateado = '% ' + (cfg.porcentaje_sopa ? Math.round(cfg.porcentaje_sopa).toString() : '0');
      this.calcularPrecios();
    });
  }

  calcularPrecios() {
    this.precioBandeja = Math.round(this.config.precio_completo * (this.config.porcentaje_bandeja / 100));
    this.precioSopa = Math.round(this.config.precio_completo * (this.config.porcentaje_sopa / 100));
  }

  onChange() {
    this.calcularPrecios();
  }

  guardar() {
    this.configService.updateConfig(this.config).subscribe(cfg => {
      this.config = cfg;
      this.calcularPrecios();
      alert('Configuración actualizada correctamente');
    });
  }

  regresar() {
    this.router.navigate(['/admin']);
  }

  formatCurrency(valor: number): string {
    if (!valor) return '$0';
    return valor.toLocaleString('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 });
  }

  formatNumber(valor: number): string {
    if (!valor) return '';
    return valor.toLocaleString('es-CO');
  }

  onPrecioCompletoInput(event: any) {
    const raw = event.target.value.replace(/[^\d]/g, '');
    this.config.precio_completo = Number(raw);
    this.precioCompletoFormateado = '$ ' + (raw ? Number(raw).toLocaleString('es-CO') : '0');
    this.calcularPrecios();
  }

  onPorcentajeBandejaInput(event: any) {
    const raw = event.target.value.replace(/[^\d]/g, '');
    this.config.porcentaje_bandeja = Number(raw);
    this.porcentajeBandejaFormateado = '% ' + (raw ? Number(raw).toString() : '0');
    this.calcularPrecios();
  }

  onPorcentajeSopaInput(event: any) {
    const raw = event.target.value.replace(/[^\d]/g, '');
    this.config.porcentaje_sopa = Number(raw);
    this.porcentajeSopaFormateado = '% ' + (raw ? Number(raw).toString() : '0');
    this.calcularPrecios();
  }
} 