/**
 * @aurora-catalyst-generated
 * @source cliter/<%= it.fmt.toKebabCase(it.schema.boundedContextName) %>/<%= it.fmt.toKebabCase(it.schema.moduleName) %>.aurora.yaml
 */
import type { Routes } from '@angular/router';

import {
  permissionDetailResolver,
  permissionListResolver,
  permissionNewResolver,
} from './permission/data-access/permission.resolvers';
import {
  tagDetailResolver,
  tagListResolver,
  tagNewResolver,
} from './tag/data-access/tag.resolvers';

export const iamRoutes: Routes = [
  {
    path: 'tag',
    loadComponent: () => import('./tag/features/tag-list.component'),
    resolve: { pagination: tagListResolver },
  },
  {
    path: 'tag/new',
    loadComponent: () => import('./tag/features/tag-detail.component'),
    data: { mode: 'new' },
    resolve: { init: tagNewResolver },
  },
  {
    path: 'tag/edit/:id',
    loadComponent: () => import('./tag/features/tag-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: tagDetailResolver },
  },
  {
    path: 'permission',
    loadComponent: () => import('./permission/features/permission-list.component'),
    resolve: { pagination: permissionListResolver },
  },
  {
    path: 'permission/new',
    loadComponent: () => import('./permission/features/permission-detail.component'),
    data: { mode: 'new' },
    resolve: { init: permissionNewResolver },
  },
  {
    path: 'permission/edit/:id',
    loadComponent: () => import('./permission/features/permission-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: permissionDetailResolver },
  },
];
