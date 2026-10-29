import { Routes } from '@angular/router';
import { authenticationGuard } from '@aurora';

export default [
  {
    path: '',
    canActivate: [authenticationGuard],
    canActivateChild: [authenticationGuard],
    loadComponent: () => import('./layout/layout.component'),
    children: [
      // The scaffold ships a placeholder home page at '/'. Replace it by generating
      // your first bounded context with the Aurora Catalyst CLI.
      {
        path: '',
        loadComponent: () => import('./home/home.component'),
      },
      {
        path: 'manual',
        loadComponent: () => import('../../../@aurora/modules/manual/manual.page'),
      },
      {
        path: 'manual/:chapterId',
        loadComponent: () => import('../../../@aurora/modules/manual/manual.page'),
      },
    ],
  },
] satisfies Routes;
