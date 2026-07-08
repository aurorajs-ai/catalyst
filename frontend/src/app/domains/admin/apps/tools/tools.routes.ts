/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import type { Routes } from '@angular/router';
import {
  keyValueDetailResolver,
  keyValueListResolver,
  keyValueNewResolver,
} from './key-value/data-access/key-value.resolvers';
import {
  migrationDetailResolver,
  migrationListResolver,
} from './migration/data-access/migration.resolvers';
import {
  procedureDetailResolver,
  procedureListResolver,
} from './procedure/data-access/procedure.resolvers';

export const toolsRoutes: Routes = [
  {
    path: 'key-value',
    loadComponent: () => import('./key-value/features/key-value-list.component'),
    resolve: { pagination: keyValueListResolver },
  },
  {
    path: 'key-value/new',
    loadComponent: () => import('./key-value/features/key-value-detail.component'),
    data: { mode: 'new' },
    resolve: { init: keyValueNewResolver },
  },
  {
    path: 'key-value/edit/:id',
    loadComponent: () => import('./key-value/features/key-value-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: keyValueDetailResolver },
  },
  {
    path: 'procedure',
    loadComponent: () => import('./procedure/features/procedure-list.component'),
    resolve: { pagination: procedureListResolver },
  },
  {
    path: 'procedure/view/:id',
    loadComponent: () => import('./procedure/features/procedure-detail.component'),
    data: { mode: 'view' },
    resolve: { item: procedureDetailResolver },
  },
  {
    path: 'migration',
    loadComponent: () => import('./migration/features/migration-list.component'),
    resolve: { pagination: migrationListResolver },
  },
  {
    path: 'migration/view/:id',
    loadComponent: () => import('./migration/features/migration-detail.component'),
    data: { mode: 'view' },
    resolve: { item: migrationDetailResolver },
  },
];
