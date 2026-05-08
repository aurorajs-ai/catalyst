/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth
 */
import type { Routes } from '@angular/router';
import { applicationListResolver } from './application/data-access/application.resolvers';
import { clientListResolver } from './client/data-access/client.resolvers';
import { scopeListResolver } from './scope/data-access/scope.resolvers';

export const oAuthRoutes: Routes = [
  {
    path: 'scope',
    loadComponent: () => import('./scope/features/scope-list.component'),
    resolve: { pagination: scopeListResolver },
  },
  {
    path: 'application',
    loadComponent: () => import('./application/features/application-list.component'),
    resolve: { pagination: applicationListResolver },
  },
  {
    path: 'client',
    loadComponent: () => import('./client/features/client-list.component'),
    resolve: { pagination: clientListResolver },
  },
];
