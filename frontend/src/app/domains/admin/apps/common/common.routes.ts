/**
 * @aurora-catalyst-generated
 * @source cliter/common
 */
import type { Routes } from '@angular/router';
import {
  countryDetailResolver,
  countryListResolver,
  countryNewResolver,
} from './country/data-access/country.resolvers';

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
];
