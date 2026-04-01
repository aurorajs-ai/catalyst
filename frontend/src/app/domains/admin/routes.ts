import { Routes } from '@angular/router';
import { authenticationGuard } from '@aurora';

export default [
  {
    path: '',
    canActivate: [authenticationGuard],
    canActivateChild: [authenticationGuard],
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
