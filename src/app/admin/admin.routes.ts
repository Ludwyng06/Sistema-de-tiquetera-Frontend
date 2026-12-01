import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'arquitectura',
    data: { roles: ['admin'] },
    loadComponent: () => import('./arquitectura/arquitectura.page').then(m => m.ArquitecturaPage)
  },
  {
    path: 'demo',
    data: { roles: ['admin'] },
    loadComponent: () => import('./demo/demo.page').then(m => m.DemoPage)
  },
  {
    path: 'operaciones',
    data: { roles: ['admin'] },
    loadComponent: () => import('./operaciones/operaciones.page').then(m => m.OperacionesPage)
  },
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
    path: 'estados',
    loadComponent: () => import('./estados/admin-estados.component').then(m => m.AdminEstadosComponent)
  },
  {
    path: 'estados/crear',
    loadComponent: () => import('./estados/estado-crear.component').then(m => m.EstadoCrearComponent)
  },
  {
    path: 'estados/detalle/:id',
    loadComponent: () => import('./estados/estado-detalle.component').then(m => m.EstadoDetalleComponent)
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
    path: 'productos/detalle/:id',
    loadComponent: () => import('./productos/producto-detalle.component').then(m => m.ProductoDetalleComponent)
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
    path: 'usuarios',
    loadComponent: () => import('./usuarios/admin-usuarios.component').then(m => m.AdminUsuariosComponent)
  },
  {
    path: 'usuarios/crear',
    loadComponent: () => import('./usuarios/usuario-crear.component').then(m => m.UsuarioCrearComponent)
  },
  {
    path: 'usuarios/detalle/:id',
    loadComponent: () => import('./usuarios/usuario-detalle.component').then(m => m.UsuarioDetalleComponent)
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
    path: 'categorias/detalle/:id',
    loadComponent: () => import('./categorias/categoria-detalle.component').then(m => m.CategoriaDetalleComponent)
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
