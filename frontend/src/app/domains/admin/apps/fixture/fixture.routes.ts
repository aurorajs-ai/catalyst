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
  largeCatalogItemDetailResolver,
  largeCatalogItemListResolver,
  largeCatalogItemNewResolver,
} from './large-catalog-item/data-access';
import { relationHostDialogListResolver } from './relation-host-dialog/data-access';
import {
  relationHostViewDetailResolver,
  relationHostViewListResolver,
  relationHostViewNewResolver,
} from './relation-host-view/data-access';
import {
  smallCatalogItemDetailResolver,
  smallCatalogItemListResolver,
  smallCatalogItemNewResolver,
} from './small-catalog-item/data-access';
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
  {
    path: 'small-catalog-item',
    loadComponent: () => import('./small-catalog-item/features/small-catalog-item-list.component'),
    resolve: { pagination: smallCatalogItemListResolver },
  },
  {
    path: 'small-catalog-item/new',
    loadComponent: () =>
      import('./small-catalog-item/features/small-catalog-item-detail.component'),
    data: { mode: 'new' },
    resolve: { init: smallCatalogItemNewResolver },
  },
  {
    path: 'small-catalog-item/edit/:id',
    loadComponent: () =>
      import('./small-catalog-item/features/small-catalog-item-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: smallCatalogItemDetailResolver },
  },
  {
    path: 'large-catalog-item',
    loadComponent: () => import('./large-catalog-item/features/large-catalog-item-list.component'),
    resolve: { pagination: largeCatalogItemListResolver },
  },
  {
    path: 'large-catalog-item/new',
    loadComponent: () =>
      import('./large-catalog-item/features/large-catalog-item-detail.component'),
    data: { mode: 'new' },
    resolve: { init: largeCatalogItemNewResolver },
  },
  {
    path: 'large-catalog-item/edit/:id',
    loadComponent: () =>
      import('./large-catalog-item/features/large-catalog-item-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: largeCatalogItemDetailResolver },
  },
  {
    path: 'relation-host-view',
    loadComponent: () => import('./relation-host-view/features/relation-host-view-list.component'),
    resolve: { pagination: relationHostViewListResolver },
  },
  {
    path: 'relation-host-view/new',
    loadComponent: () =>
      import('./relation-host-view/features/relation-host-view-detail.component'),
    data: { mode: 'new' },
    resolve: { init: relationHostViewNewResolver },
  },
  {
    path: 'relation-host-view/edit/:id',
    loadComponent: () =>
      import('./relation-host-view/features/relation-host-view-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: relationHostViewDetailResolver },
  },
  {
    path: 'relation-host-dialog',
    loadComponent: () =>
      import('./relation-host-dialog/features/relation-host-dialog-list.component'),
    resolve: { pagination: relationHostDialogListResolver },
  },
];
