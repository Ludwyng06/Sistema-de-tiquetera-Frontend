import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./mesero-dashboard/mesero-dashboard.component').then(m => m.MeseroDashboardComponent)
  },
  {
    path: 'mesas',
    loadComponent: () => import('./mesas/mesas.page').then( m => m.MesasPage)
  },
  {
    path: 'mesas/:id/orden',
    loadComponent: () => import('./orden/orden.page').then(m => m.OrdenPage)
  },
  {
    path: 'orden/:id',
    loadComponent: () => import('./orden/orden.page').then(m => m.OrdenPage)
  },
  {
    path: 'buscar-tiquetera',
    loadComponent: () => import('./buscar-tiquetera/buscar-tiquetera.component').then(m => m.BuscarTiqueteraComponent)
  },
  {
    path: 'pedidos-activos',
    loadComponent: () => import('./pedidos-activos/pedidos-activos.component').then(m => m.PedidosActivosComponent)
  },
  {
    path: 'pedido-detalle/:id',
    loadComponent: () => import('./pedido-detalle/pedido-detalle.component').then(m => m.PedidoDetalleComponent)
  }
]; 