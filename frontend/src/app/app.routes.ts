import { Routes } from '@angular/router';
import { callbackGuard } from '../@aurora/modules/authentication/guards/callback.guard';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('./domains/auth/routes'),
  },
  {
    path: 'callback',
    canActivate: [callbackGuard],
    children: [],
  },
  {
    path: '',
    loadChildren: () => import('./domains/admin/routes'),
  },
];
