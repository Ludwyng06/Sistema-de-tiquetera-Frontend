import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'config-precios-comidas',
    loadComponent: () => import('./config-precios-comidas/admin-config-precios-comidas.component').then(m => m.AdminConfigPreciosComidasComponent)
  },
  {
    path: '',
    loadComponent: () => import('./admin-dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent)
  },
  {
    path: 'mesas',
    loadComponent: () => import('./mesas/admin-mesas.component').then(m => m.AdminMesasComponent)
  },
  {
    path: 'productos',
    loadComponent: () => import('./productos/admin-productos.component').then(m => m.AdminProductosComponent)
  },
  {
    path: 'productos/crear',
    loadComponent: () => import('./productos/producto-crear.component').then(m => m.ProductoCrearComponent)
  },
  {
    path: 'clientes',
    loadComponent: () => import('./clientes/admin-clientes.component').then(m => m.AdminClientesComponent)
  },
  {
    path: 'clientes/crear',
    loadComponent: () => import('./clientes/cliente-form.component').then(m => m.ClienteFormComponent)
  },
  {
    path: 'clientes/detalle/:id',
    loadComponent: () => import('./clientes/cliente-detalle.component').then(m => m.ClienteDetalleComponent)
  },
  {
    path: 'clientes/editar/:id',
    loadComponent: () => import('./clientes/cliente-form.component').then(m => m.ClienteFormComponent)
  },
  {
    path: 'tiqueteras',
    loadComponent: () => import('./tiqueteras/admin-tiqueteras.component').then(m => m.AdminTiqueterasComponent)
  },
  {
    path: 'tiqueteras/detalle/:id',
    loadComponent: () => import('./tiqueteras/tiquetera-detalle.component').then(m => m.TiqueteraDetalleComponent)
  },
  {
    path: 'tiqueteras/editar/:id',
    loadComponent: () => import('./tiqueteras/tiquetera-editar.component').then(m => m.TiqueteraEditarComponent)
  },
  {
    path: 'tiqueteras/crear',
    loadComponent: () => import('./tiqueteras/tiquetera-crear.component').then(m => m.TiqueteraCrearComponent)
  },
  {
    path: 'categorias',
    loadComponent: () => import('./categorias/admin-categorias.component').then(m => m.AdminCategoriasComponent)
  },
  {
    path: 'categorias/crear',
    loadComponent: () => import('./categorias/categoria-crear.component').then(m => m.CategoriaCrearComponent)
  },
  {
    path: 'reportes',
    loadComponent: () => import('./reportes/admin-reportes.component').then(m => m.AdminReportesComponent)
  },
  {
    path: 'comidas',
    loadComponent: () => import('./comidas/admin-comidas.component').then(m => m.AdminComidasComponent)
  },
  {
    path: 'comidas/crear',
    loadComponent: () => import('./comidas/admin-comida-form.component').then(m => m.AdminComidaFormComponent)
  },
  {
    path: 'comidas/:id',
    loadComponent: () => import('./comidas/admin-comida-detalle.component').then(m => m.AdminComidaDetalleComponent)
  },
  {
    path: 'tipos-comida',
    loadComponent: () => import('./comidas/admin-tipos-comida.component').then(m => m.AdminTiposComidaComponent)
  },
  {
    path: 'tipos-comida/crear',
    loadComponent: () => import('./comidas/tipo-comida-form.component').then(m => m.TipoComidaFormComponent)
  },
  {
    path: 'tipos-comida/:id',
    loadComponent: () => import('./comidas/tipo-comida-detalle.component').then(m => m.TipoComidaDetalleComponent)
  }
]; 