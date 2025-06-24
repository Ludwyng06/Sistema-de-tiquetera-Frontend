import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./cliente-dashboard/cliente-dashboard.component').then(m => m.ClienteDashboardComponent)
  },
  {
    path: 'tiquetera/:id',
    loadComponent: () => import('./cliente-tiquetera-detalle.component').then(m => m.ClienteTiqueteraDetalleComponent)
  },
  {
    path: 'historial',
    loadComponent: () => import('./historial-tickets/historial-tickets.component').then(m => m.HistorialTicketsComponent)
  },
  {
    path: 'detalle-dia/:fecha',
    loadComponent: () => import('./detalle-dia/detalle-dia.component').then(m => m.DetalleDiaComponent)
  }
]; 