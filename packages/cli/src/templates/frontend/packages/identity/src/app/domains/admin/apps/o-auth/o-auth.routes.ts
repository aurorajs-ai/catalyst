/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth
 */
import type { Routes } from '@angular/router';
import { accessTokenListResolver } from './access-token/data-access';
import { applicationListResolver } from './application/data-access';
import { authorizationCodeListResolver } from './authorization-code/data-access';
import { clientListResolver } from './client/data-access';
import { refreshTokenListResolver } from './refresh-token/data-access';
import { scopeListResolver } from './scope/data-access';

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
  {
    path: 'access-token',
    loadComponent: () => import('./access-token/features/access-token-list.component'),
    resolve: { pagination: accessTokenListResolver },
  },
  {
    path: 'refresh-token',
    loadComponent: () => import('./refresh-token/features/refresh-token-list.component'),
    resolve: { pagination: refreshTokenListResolver },
  },
  {
    path: 'authorization-code',
    loadComponent: () => import('./authorization-code/features/authorization-code-list.component'),
    resolve: { pagination: authorizationCodeListResolver },
  },
];
