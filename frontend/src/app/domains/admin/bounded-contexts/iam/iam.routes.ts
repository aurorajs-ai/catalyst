import { Routes } from '@angular/router';

export const iamRoutes: Routes = [
  {
    path: 'users',
    loadComponent: () => import('./users/features/users-list.component'),
  },
  {
    path: 'users/:id',
    loadComponent: () => import('./users/features/users-detail.component'),
  },
];
