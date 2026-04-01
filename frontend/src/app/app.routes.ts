import { Routes } from '@angular/router';
import { authenticationCodeCallbackGuard } from '@aurora';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('./domains/auth/routes'),
  },
  {
    path: 'callback',
    canActivate: [authenticationCodeCallbackGuard],
    children: [],
  },
  {
    path: '',
    loadChildren: () => import('./domains/admin/routes'),
  },
];
