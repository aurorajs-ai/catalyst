/**
 * @aurora-catalyst-generated
 * @source cliter/hub
 */
import type { Routes } from '@angular/router';
import { appListResolver } from './app/data-access/app.resolvers';

export const hubRoutes: Routes = [
  // Default HUB landing: the app-launcher dashboard (H0 decision: dashboard = post-login landing).
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./dashboard/features/hub-dashboard.component'),
  },
  {
    path: 'app',
    loadComponent: () => import('./app/features/app-list.component'),
    resolve: { pagination: appListResolver },
  },
];
