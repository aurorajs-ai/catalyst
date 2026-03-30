import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./layout/layout.component'),
    children: [
      { path: '', redirectTo: 'iam/users', pathMatch: 'full' as const },
      {
        path: 'iam',
        loadChildren: () => import('./bounded-contexts/iam/iam.routes').then((m) => m.iamRoutes),
      },
    ],
  },
] satisfies Routes;
