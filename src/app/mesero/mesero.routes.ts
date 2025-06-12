import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./mesero-dashboard/mesero-dashboard.component').then(m => m.MeseroDashboardComponent)
  }
]; 