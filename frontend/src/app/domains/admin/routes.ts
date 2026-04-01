import { Routes } from '@angular/router';
import { AuthGuard } from '@aurora';

export default [
  {
    path: '',
    canActivate: [AuthGuard],
    canActivateChild: [AuthGuard],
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
