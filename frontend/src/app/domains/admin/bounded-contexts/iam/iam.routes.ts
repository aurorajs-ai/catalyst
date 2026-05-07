/**
 * @aurora-catalyst-generated
 * @source cliter/<%= it.fmt.toKebabCase(it.schema.boundedContextName) %>
 */
import type { Routes } from '@angular/router';

import {
  accountDetailResolver,
  accountListResolver,
  accountNewResolver,
} from './account/data-access/account.resolvers';
import {
  boundedContextDetailResolver,
  boundedContextListResolver,
  boundedContextNewResolver,
} from './bounded-context/data-access/bounded-context.resolvers';
import { permissionListResolver } from './permission/data-access/permission.resolvers';
import {
  roleDetailResolver,
  roleListResolver,
  roleNewResolver,
} from './role/data-access/role.resolvers';
import { tagListResolver } from './tag/data-access/tag.resolvers';
import { tenantListResolver } from './tenant/data-access/tenant.resolvers';
import {
  userDetailResolver,
  userListResolver,
  userNewResolver,
} from './user/data-access/user.resolvers';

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
  {
    path: 'role',
    loadComponent: () => import('./role/features/role-list.component'),
    resolve: { pagination: roleListResolver },
  },
  {
    path: 'role/new',
    loadComponent: () => import('./role/features/role-detail.component'),
    data: { mode: 'new' },
    resolve: { init: roleNewResolver },
  },
  {
    path: 'role/edit/:id',
    loadComponent: () => import('./role/features/role-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: roleDetailResolver },
  },
  {
    path: 'account',
    loadComponent: () => import('./account/features/account-list.component'),
    resolve: { pagination: accountListResolver },
  },
  {
    path: 'account/new',
    loadComponent: () => import('./account/features/account-detail.component'),
    data: { mode: 'new' },
    resolve: { init: accountNewResolver },
  },
  {
    path: 'account/edit/:id',
    loadComponent: () => import('./account/features/account-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: accountDetailResolver },
  },
  {
    path: 'user',
    loadComponent: () => import('./user/features/user-list.component'),
    resolve: { pagination: userListResolver },
  },
  {
    path: 'user/new',
    loadComponent: () => import('./user/features/user-detail.component'),
    data: { mode: 'new' },
    resolve: { init: userNewResolver },
  },
  {
    path: 'user/edit/:id',
    loadComponent: () => import('./user/features/user-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: userDetailResolver },
  },
];
