/**
 * @aurora-catalyst-generated
 * @source blueprint/common
 */
import type { Routes } from '@angular/router';
import {
  administrativeAreaLevel1DetailResolver,
  administrativeAreaLevel1ListResolver,
  administrativeAreaLevel1NewResolver,
} from './administrative-area-level-1/data-access';
import {
  administrativeAreaLevel2DetailResolver,
  administrativeAreaLevel2ListResolver,
  administrativeAreaLevel2NewResolver,
} from './administrative-area-level-2/data-access';
import {
  administrativeAreaLevel3DetailResolver,
  administrativeAreaLevel3ListResolver,
  administrativeAreaLevel3NewResolver,
} from './administrative-area-level-3/data-access';
import {
  countryDetailResolver,
  countryListResolver,
  countryNewResolver,
} from './country/data-access';
import { langDetailResolver, langListResolver, langNewResolver } from './lang/data-access';

export const commonRoutes: Routes = [
  {
    path: 'country',
    loadComponent: () => import('./country/features/country-list.component'),
    resolve: { pagination: countryListResolver },
  },
  {
    path: 'country/new',
    loadComponent: () => import('./country/features/country-detail.component'),
    data: { mode: 'new' },
    resolve: { init: countryNewResolver },
  },
  {
    path: 'country/new/:id/:langId',
    loadComponent: () => import('./country/features/country-detail.component'),
    data: { mode: 'new' },
    resolve: { init: countryNewResolver },
  },
  {
    path: 'country/edit/:id',
    loadComponent: () => import('./country/features/country-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: countryDetailResolver },
  },
  {
    path: 'country/edit/:id/:langId',
    loadComponent: () => import('./country/features/country-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: countryDetailResolver },
  },
  {
    path: 'lang',
    loadComponent: () => import('./lang/features/lang-list.component'),
    resolve: { pagination: langListResolver },
  },
  {
    path: 'lang/new',
    loadComponent: () => import('./lang/features/lang-detail.component'),
    data: { mode: 'new' },
    resolve: { init: langNewResolver },
  },
  {
    path: 'lang/edit/:id',
    loadComponent: () => import('./lang/features/lang-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: langDetailResolver },
  },
  {
    path: 'administrative-area-level-1',
    loadComponent: () =>
      import('./administrative-area-level-1/features/administrative-area-level-1-list.component'),
    resolve: { pagination: administrativeAreaLevel1ListResolver },
  },
  {
    path: 'administrative-area-level-1/new',
    loadComponent: () =>
      import('./administrative-area-level-1/features/administrative-area-level-1-detail.component'),
    data: { mode: 'new' },
    resolve: { init: administrativeAreaLevel1NewResolver },
  },
  {
    path: 'administrative-area-level-1/edit/:id',
    loadComponent: () =>
      import('./administrative-area-level-1/features/administrative-area-level-1-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: administrativeAreaLevel1DetailResolver },
  },
  {
    path: 'administrative-area-level-2',
    loadComponent: () =>
      import('./administrative-area-level-2/features/administrative-area-level-2-list.component'),
    resolve: { pagination: administrativeAreaLevel2ListResolver },
  },
  {
    path: 'administrative-area-level-2/new',
    loadComponent: () =>
      import('./administrative-area-level-2/features/administrative-area-level-2-detail.component'),
    data: { mode: 'new' },
    resolve: { init: administrativeAreaLevel2NewResolver },
  },
  {
    path: 'administrative-area-level-2/edit/:id',
    loadComponent: () =>
      import('./administrative-area-level-2/features/administrative-area-level-2-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: administrativeAreaLevel2DetailResolver },
  },
  {
    path: 'administrative-area-level-3',
    loadComponent: () =>
      import('./administrative-area-level-3/features/administrative-area-level-3-list.component'),
    resolve: { pagination: administrativeAreaLevel3ListResolver },
  },
  {
    path: 'administrative-area-level-3/new',
    loadComponent: () =>
      import('./administrative-area-level-3/features/administrative-area-level-3-detail.component'),
    data: { mode: 'new' },
    resolve: { init: administrativeAreaLevel3NewResolver },
  },
  {
    path: 'administrative-area-level-3/edit/:id',
    loadComponent: () =>
      import('./administrative-area-level-3/features/administrative-area-level-3-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: administrativeAreaLevel3DetailResolver },
  },
];
