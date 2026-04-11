/**
 * @aurora-catalyst-generated
 * @source cliter/<%= it.fmt.toKebabCase(it.schema.boundedContextName) %>/<%= it.fmt.toKebabCase(it.schema.moduleName) %>.aurora.yaml
 */
import type { Routes } from '@angular/router';

import {
  tagDetailResolver,
  tagListResolver,
  tagNewResolver,
} from './tag/data-access/tag.resolvers';

export const iamRoutes: Routes = [
  {
    path: 'users',
    loadComponent: () => import('./users/features/users-list.component'),
  },
  {
    path: 'users/:id',
    loadComponent: () => import('./users/features/users-detail.component'),
  },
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
];
