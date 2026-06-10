/**
 * @aurora-catalyst-generated
 * @source cliter/hub
 *
 * DIVERGENCE NOTE (design D6 / HR-CODEGEN-001):
 * The `canActivate: [permissionGuard(...)]` guards were added by hand (change
 * `add-permission-gated-navigation`). The aurora-catalyst-cli `*.routes.ts` template does
 * NOT yet emit route guards from the schema. The next `catalyst generate --force` will
 * surface a conflict via `.origin` reconciliation rather than silently dropping these guards.
 * Tracked in the backlog: teach the routes template to emit `permissionGuard` from the YAML
 * schema so regen auto-preserves this.
 */
import type { Routes } from '@angular/router';
import { permissionGuard } from '@aurora';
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
    canActivate: [permissionGuard('hub.dashboard.access')],
    loadComponent: () =>
      import('./dashboard/features/hub-dashboard.component'),
  },
  {
    path: 'app',
    canActivate: [permissionGuard('hub.app.get')],
    loadComponent: () => import('./app/features/app-list.component'),
    resolve: { pagination: appListResolver },
  },
];
