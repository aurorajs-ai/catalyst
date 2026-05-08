/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth
 */
import type { Routes } from '@angular/router';
import { scopeListResolver } from './scope/data-access/scope.resolvers';

export const oAuthRoutes: Routes = [
  {
    path: 'scope',
    loadComponent: () => import('./scope/features/scope-list.component'),
    resolve: { pagination: scopeListResolver },
  },
];
