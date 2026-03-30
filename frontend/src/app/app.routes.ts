import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('./domains/auth/routes'),
  },
  {
    path: '',
    loadChildren: () => import('./domains/admin/routes'),
  },
];
