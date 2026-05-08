import { Routes } from '@angular/router';
import { authenticationGuard } from '@aurora';

export default [
  {
    path: '',
    canActivate: [authenticationGuard],
    canActivateChild: [authenticationGuard],
    loadComponent: () => import('./layout/layout.component'),
    children: [
      {
        path: 'dashboard',
        loadChildren: () =>
          import('./bounded-contexts/dashboard/dashboard.routes').then((m) => m.dashboardRoutes),
      },
      {
        path: 'iam',
        loadChildren: () => import('./bounded-contexts/iam/iam.routes').then((m) => m.iamRoutes),
      },
      {
        path: 'o-auth',
        loadChildren: () =>
          import('./bounded-contexts/o-auth/o-auth.routes').then((m) => m.oAuthRoutes),
      },
    ],
  },
] satisfies Routes;
