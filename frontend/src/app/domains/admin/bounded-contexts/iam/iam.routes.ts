/**
 * @aurora-catalyst-generated
 * @source cliter/<%= it.fmt.toKebabCase(it.schema.boundedContextName) %>
 */
import type { Routes } from '@angular/router';

import {
  boundedContextDetailResolver,
  boundedContextListResolver,
  boundedContextNewResolver,
} from './bounded-context/data-access/bounded-context.resolvers';
import { permissionListResolver } from './permission/data-access/permission.resolvers';
import { tagListResolver } from './tag/data-access/tag.resolvers';
import { tenantListResolver } from './tenant/data-access/tenant.resolvers';

export const iamRoutes: Routes = [
  {
    path: 'tag',
    loadComponent: () => import('./tag/features/tag-list.component'),
    resolve: { pagination: tagListResolver },
  },
  {
    path: 'permission',
    loadComponent: () => import('./permission/features/permission-list.component'),
    resolve: { pagination: permissionListResolver },
  },
  {
    path: 'bounded-context',
    loadComponent: () => import('./bounded-context/features/bounded-context-list.component'),
    resolve: { pagination: boundedContextListResolver },
  },
  {
    path: 'bounded-context/new',
    loadComponent: () => import('./bounded-context/features/bounded-context-detail.component'),
    data: { mode: 'new' },
    resolve: { init: boundedContextNewResolver },
  },
  {
    path: 'bounded-context/edit/:id',
    loadComponent: () => import('./bounded-context/features/bounded-context-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: boundedContextDetailResolver },
  },
  {
    path: 'tenant',
    loadComponent: () => import('./tenant/features/tenant-list.component'),
    resolve: { pagination: tenantListResolver },
  },
];
