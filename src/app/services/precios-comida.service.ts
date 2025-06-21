import { Injectable } from '@angular/core';
import { ConfigPreciosComidas } from './config-precios-comidas.service';

@Injectable({ providedIn: 'root' })
export class PreciosComidaService {
  getPrecios(config: ConfigPreciosComidas, contexto: { esTiquetera: boolean, precioTiquetera?: number, ticketsAsignados?: number }) {
    console.log('      [PreciosService] Config:', config);
    console.log('      [PreciosService] Contexto:', contexto);
    
    let precioCompleto = config.precio_completo;
    
    if (contexto.esTiquetera && contexto.precioTiquetera && contexto.ticketsAsignados) {
      console.log('      [PreciosService] Calculando precio para tiquetera');
      console.log('      [PreciosService] precioTiquetera:', contexto.precioTiquetera);
      console.log('      [PreciosService] ticketsAsignados:', contexto.ticketsAsignados);
      
      precioCompleto = Math.round(contexto.precioTiquetera / contexto.ticketsAsignados);
      console.log('      [PreciosService] Precio completo calculado:', precioCompleto);
    } else {
      console.log('      [PreciosService] Usando precio completo base:', precioCompleto);
    }
    
    const precioBandeja = Math.round(precioCompleto * (config.porcentaje_bandeja / 100));
    const precioSopa = Math.round(precioCompleto * (config.porcentaje_sopa / 100));
    
    const resultado = {
      completo: Number(precioCompleto),
      bandeja: Math.round(Number(precioCompleto) * (Number(config.porcentaje_bandeja) / 100)),
      sopa: Math.round(Number(precioCompleto) * (Number(config.porcentaje_sopa) / 100))
    };
    console.log('      [PreciosService] Resultado final:', resultado);
    
    return resultado;
  }

  formatearPrecio(valor: number): string {
    return '$ ' + (valor ? valor.toLocaleString('es-CO') : '0');
  }
} 