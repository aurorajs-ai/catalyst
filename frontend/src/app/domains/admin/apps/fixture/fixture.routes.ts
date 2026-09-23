/**
 * @aurora-catalyst-generated
 * @source cliter/fixture
 */
import type { Routes } from '@angular/router';
import { customFieldChildListResolver } from './custom-field-child/data-access';
import {
  customFieldParentDetailResolver,
  customFieldParentListResolver,
  customFieldParentNewResolver,
} from './custom-field-parent/data-access';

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
];
