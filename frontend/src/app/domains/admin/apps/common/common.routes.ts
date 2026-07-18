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
import {
  langDetailResolver,
  langListResolver,
  langNewResolver,
} from './lang/data-access/lang.resolvers';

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
];
