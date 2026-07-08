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
  // Default HUB landing: the app-launcher launchpad (H0 decision: launchpad = post-login landing).
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'launchpad',
  },
  {
    path: 'launchpad',
    canActivate: [permissionGuard('hub.launchpad.access')],
    loadComponent: () => import('./launchpad/features/hub-launchpad.component'),
  },
  {
    path: 'app',
    canActivate: [permissionGuard('hub.app.get')],
    loadComponent: () => import('./app/features/app-list.component'),
    resolve: { pagination: appListResolver },
  },
];
