/**
 * @aurora-catalyst-generated
 * @source cliter/biller
 */
import type { Routes } from '@angular/router';
import { chargeListResolver } from './charge/data-access/charge.resolvers';
import {
  customerDetailResolver,
  customerListResolver,
  customerNewResolver,
} from './customer/data-access/customer.resolvers';
import {
  deviceDetailResolver,
  deviceListResolver,
  deviceNewResolver,
} from './device/data-access/device.resolvers';
import { promotionListResolver } from './promotion/data-access/promotion.resolvers';
import {
  serviceDetailResolver,
  serviceListResolver,
  serviceNewResolver,
} from './service/data-access/service.resolvers';
import { tariffListResolver } from './tariff/data-access/tariff.resolvers';
import {
  transitDetailResolver,
  transitListResolver,
  transitNewResolver,
} from './transit/data-access/transit.resolvers';

export const billerRoutes: Routes = [
  {
    path: 'customer',
    loadComponent: () => import('./customer/features/customer-list.component'),
    resolve: { pagination: customerListResolver },
  },
  {
    path: 'customer/new',
    loadComponent: () => import('./customer/features/customer-detail.component'),
    data: { mode: 'new' },
    resolve: { init: customerNewResolver },
  },
  {
    path: 'customer/edit/:id',
    loadComponent: () => import('./customer/features/customer-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: customerDetailResolver },
  },
  {
    path: 'tariff',
    loadComponent: () => import('./tariff/features/tariff-list.component'),
    resolve: { pagination: tariffListResolver },
  },
  {
    path: 'device',
    loadComponent: () => import('./device/features/device-list.component'),
    resolve: { pagination: deviceListResolver },
  },
  {
    path: 'device/new',
    loadComponent: () => import('./device/features/device-detail.component'),
    data: { mode: 'new' },
    resolve: { init: deviceNewResolver },
  },
  {
    path: 'device/edit/:id',
    loadComponent: () => import('./device/features/device-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: deviceDetailResolver },
  },
  {
    path: 'transit',
    loadComponent: () => import('./transit/features/transit-list.component'),
    resolve: { pagination: transitListResolver },
  },
  {
    path: 'transit/new',
    loadComponent: () => import('./transit/features/transit-detail.component'),
    data: { mode: 'new' },
    resolve: { init: transitNewResolver },
  },
  {
    path: 'transit/edit/:id',
    loadComponent: () => import('./transit/features/transit-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: transitDetailResolver },
  },
  {
    path: 'service',
    loadComponent: () => import('./service/features/service-list.component'),
    resolve: { pagination: serviceListResolver },
  },
  {
    path: 'service/new',
    loadComponent: () => import('./service/features/service-detail.component'),
    data: { mode: 'new' },
    resolve: { init: serviceNewResolver },
  },
  {
    path: 'service/edit/:id',
    loadComponent: () => import('./service/features/service-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: serviceDetailResolver },
  },
  {
    path: 'promotion',
    loadComponent: () => import('./promotion/features/promotion-list.component'),
    resolve: { pagination: promotionListResolver },
  },
  {
    path: 'charge',
    loadComponent: () => import('./charge/features/charge-list.component'),
    resolve: { pagination: chargeListResolver },
  },
];
