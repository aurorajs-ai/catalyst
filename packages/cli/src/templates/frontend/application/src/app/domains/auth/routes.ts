import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./layout'),
    children: [
      { path: 'sign-in', loadComponent: () => import('./sign-in/sign-in.component') },
      { path: 'sign-up', loadComponent: () => import('./sign-up/sign-up.component') },
      { path: '', redirectTo: 'sign-in', pathMatch: 'full' as const },
    ],
  },
] satisfies Routes;
