/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth
 */
import type { Routes } from '@angular/router';
import {
  scopeDetailResolver,
  scopeListResolver,
  scopeNewResolver,
} from './scope/data-access/scope.resolvers';

export const oAuthRoutes: Routes = [
  {
    path: 'scope',
    loadComponent: () => import('./scope/features/scope-list.component'),
    resolve: { pagination: scopeListResolver },
  },
  {
    path: 'scope/new',
    loadComponent: () => import('./scope/features/scope-detail.component'),
    data: { mode: 'new' },
    resolve: { init: scopeNewResolver },
  },
  {
    path: 'scope/edit/:id',
    loadComponent: () => import('./scope/features/scope-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: scopeDetailResolver },
  },
];
