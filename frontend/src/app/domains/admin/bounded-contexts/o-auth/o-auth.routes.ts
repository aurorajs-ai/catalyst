/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth
 */
import type { Routes } from '@angular/router';
import {
  accessTokenDetailResolver,
  accessTokenListResolver,
  accessTokenNewResolver,
} from './access-token/data-access/access-token.resolvers';
import { applicationListResolver } from './application/data-access/application.resolvers';
import { clientListResolver } from './client/data-access/client.resolvers';
import {
  refreshTokenDetailResolver,
  refreshTokenListResolver,
  refreshTokenNewResolver,
} from './refresh-token/data-access/refresh-token.resolvers';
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
  {
    path: 'access-token',
    loadComponent: () => import('./access-token/features/access-token-list.component'),
    resolve: { pagination: accessTokenListResolver },
  },
  {
    path: 'access-token/new',
    loadComponent: () => import('./access-token/features/access-token-detail.component'),
    data: { mode: 'new' },
    resolve: { init: accessTokenNewResolver },
  },
  {
    path: 'access-token/edit/:id',
    loadComponent: () => import('./access-token/features/access-token-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: accessTokenDetailResolver },
  },
  {
    path: 'refresh-token',
    loadComponent: () => import('./refresh-token/features/refresh-token-list.component'),
    resolve: { pagination: refreshTokenListResolver },
  },
  {
    path: 'refresh-token/new',
    loadComponent: () => import('./refresh-token/features/refresh-token-detail.component'),
    data: { mode: 'new' },
    resolve: { init: refreshTokenNewResolver },
  },
  {
    path: 'refresh-token/edit/:id',
    loadComponent: () => import('./refresh-token/features/refresh-token-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: refreshTokenDetailResolver },
  },
];
