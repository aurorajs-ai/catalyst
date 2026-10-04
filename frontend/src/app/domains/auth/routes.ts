import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./layout'),
    children: [
      { path: 'sign-in', loadComponent: () => import('./sign-in/sign-in.component') },
      { path: 'sign-up', loadComponent: () => import('./sign-up/sign-up.component') },
      {
        path: 'forgot-password',
        loadComponent: () => import('./forgot-password/forgot-password.component'),
      },
      {
        path: 'reset-password/:token',
        loadComponent: () => import('./reset-password/reset-password.component'),
      },
      { path: '', redirectTo: 'sign-in', pathMatch: 'full' as const },
    ],
  },
] satisfies Routes;
