{
  path: 'comidas/crear',
  loadComponent: () => import('./admin-comida-form.component').then(m => m.AdminComidaFormComponent)
},
{
  path: 'comidas/:id',
  loadComponent: () => import('./admin-comida-detalle.component').then(m => m.AdminComidaDetalleComponent)
}, 