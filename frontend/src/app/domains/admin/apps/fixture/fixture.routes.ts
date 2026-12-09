/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture
 */
import type { Routes } from '@angular/router';
import { customFieldChildListResolver } from './custom-field-child/data-access';
import {
  customFieldParentDetailResolver,
  customFieldParentListResolver,
  customFieldParentNewResolver,
} from './custom-field-parent/data-access';
import {
  statefulItemDetailResolver,
  statefulItemListResolver,
  statefulItemNewResolver,
} from './stateful-item/data-access';

export const fixtureRoutes: Routes = [
  {
    path: 'custom-field-parent',
    loadComponent: () =>
      import('./custom-field-parent/features/custom-field-parent-list.component'),
    resolve: { pagination: customFieldParentListResolver },
  },
  {
    path: 'custom-field-parent/new',
    loadComponent: () =>
      import('./custom-field-parent/features/custom-field-parent-detail.component'),
    data: { mode: 'new' },
    resolve: { init: customFieldParentNewResolver },
  },
  {
    path: 'custom-field-parent/new/:id/:langId',
    loadComponent: () =>
      import('./custom-field-parent/features/custom-field-parent-detail.component'),
    data: { mode: 'new' },
    resolve: { init: customFieldParentNewResolver },
  },
  {
    path: 'custom-field-parent/edit/:id',
    loadComponent: () =>
      import('./custom-field-parent/features/custom-field-parent-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: customFieldParentDetailResolver },
  },
  {
    path: 'custom-field-parent/edit/:id/:langId',
    loadComponent: () =>
      import('./custom-field-parent/features/custom-field-parent-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: customFieldParentDetailResolver },
  },
  {
    path: 'custom-field-child',
    loadComponent: () => import('./custom-field-child/features/custom-field-child-list.component'),
    resolve: { pagination: customFieldChildListResolver },
  },
  {
    path: 'stateful-item',
    loadComponent: () => import('./stateful-item/features/stateful-item-list.component'),
    resolve: { pagination: statefulItemListResolver },
  },
  {
    path: 'stateful-item/new',
    loadComponent: () => import('./stateful-item/features/stateful-item-detail.component'),
    data: { mode: 'new' },
    resolve: { init: statefulItemNewResolver },
  },
  {
    path: 'stateful-item/edit/:id',
    loadComponent: () => import('./stateful-item/features/stateful-item-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: statefulItemDetailResolver },
  },
];
