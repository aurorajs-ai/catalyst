/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal
 */
import type { Routes } from '@angular/router';
import {
  positionDetailResolver,
  positionListResolver,
  positionNewResolver,
} from './position/data-access';
import {
  taxGroupDetailResolver,
  taxGroupListResolver,
  taxGroupNewResolver,
} from './tax-group/data-access';
import { taxDetailResolver, taxListResolver, taxNewResolver } from './tax/data-access';

export const fiscalRoutes: Routes = [
  {
    path: 'tax-group',
    loadComponent: () => import('./tax-group/features/tax-group-list.component'),
    resolve: { pagination: taxGroupListResolver },
  },
  {
    path: 'tax-group/new',
    loadComponent: () => import('./tax-group/features/tax-group-detail.component'),
    data: { mode: 'new' },
    resolve: { init: taxGroupNewResolver },
  },
  {
    path: 'tax-group/edit/:id',
    loadComponent: () => import('./tax-group/features/tax-group-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: taxGroupDetailResolver },
  },
  {
    path: 'position',
    loadComponent: () => import('./position/features/position-list.component'),
    resolve: { pagination: positionListResolver },
  },
  {
    path: 'position/new',
    loadComponent: () => import('./position/features/position-detail.component'),
    data: { mode: 'new' },
    resolve: { init: positionNewResolver },
  },
  {
    path: 'position/edit/:id',
    loadComponent: () => import('./position/features/position-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: positionDetailResolver },
  },
  {
    path: 'tax',
    loadComponent: () => import('./tax/features/tax-list.component'),
    resolve: { pagination: taxListResolver },
  },
  {
    path: 'tax/new',
    loadComponent: () => import('./tax/features/tax-detail.component'),
    data: { mode: 'new' },
    resolve: { init: taxNewResolver },
  },
  {
    path: 'tax/edit/:id',
    loadComponent: () => import('./tax/features/tax-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: taxDetailResolver },
  },
];
