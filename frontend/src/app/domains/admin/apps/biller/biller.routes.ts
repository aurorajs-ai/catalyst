/**
 * @aurora-catalyst-generated
 * @source cliter/biller
 */
import type { Routes } from '@angular/router';
import {
  billingPeriodDetailResolver,
  billingPeriodListResolver,
  billingPeriodNewResolver,
} from './billing-period/data-access/billing-period.resolvers';
import {
  billingRunErrorDetailResolver,
  billingRunErrorListResolver,
  billingRunErrorNewResolver,
} from './billing-run-error/data-access/billing-run-error.resolvers';
import {
  billingRunStageDetailResolver,
  billingRunStageListResolver,
  billingRunStageNewResolver,
} from './billing-run-stage/data-access/billing-run-stage.resolvers';
import {
  billingRunDetailResolver,
  billingRunListResolver,
  billingRunNewResolver,
} from './billing-run/data-access/billing-run.resolvers';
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
import {
  invoiceLineDetailResolver,
  invoiceLineListResolver,
  invoiceLineNewResolver,
} from './invoice-line/data-access/invoice-line.resolvers';
import {
  invoiceDetailResolver,
  invoiceListResolver,
  invoiceNewResolver,
} from './invoice/data-access/invoice.resolvers';
import {
  remittanceDetailResolver,
  remittanceListResolver,
  remittanceNewResolver,
} from './remittance/data-access/remittance.resolvers';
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
    path: 'charge',
    loadComponent: () => import('./charge/features/charge-list.component'),
    resolve: { pagination: chargeListResolver },
  },
  {
    path: 'billing-run',
    loadComponent: () => import('./billing-run/features/billing-run-list.component'),
    resolve: { pagination: billingRunListResolver },
  },
  {
    path: 'billing-run/new',
    loadComponent: () => import('./billing-run/features/billing-run-detail.component'),
    data: { mode: 'new' },
    resolve: { init: billingRunNewResolver },
  },
  {
    path: 'billing-run/edit/:id',
    loadComponent: () => import('./billing-run/features/billing-run-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: billingRunDetailResolver },
  },
  {
    path: 'billing-run-stage',
    loadComponent: () => import('./billing-run-stage/features/billing-run-stage-list.component'),
    resolve: { pagination: billingRunStageListResolver },
  },
  {
    path: 'billing-run-stage/new',
    loadComponent: () => import('./billing-run-stage/features/billing-run-stage-detail.component'),
    data: { mode: 'new' },
    resolve: { init: billingRunStageNewResolver },
  },
  {
    path: 'billing-run-stage/edit/:id',
    loadComponent: () => import('./billing-run-stage/features/billing-run-stage-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: billingRunStageDetailResolver },
  },
  {
    path: 'billing-run-error',
    loadComponent: () => import('./billing-run-error/features/billing-run-error-list.component'),
    resolve: { pagination: billingRunErrorListResolver },
  },
  {
    path: 'billing-run-error/new',
    loadComponent: () => import('./billing-run-error/features/billing-run-error-detail.component'),
    data: { mode: 'new' },
    resolve: { init: billingRunErrorNewResolver },
  },
  {
    path: 'billing-run-error/edit/:id',
    loadComponent: () => import('./billing-run-error/features/billing-run-error-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: billingRunErrorDetailResolver },
  },
  {
    path: 'billing-period',
    loadComponent: () => import('./billing-period/features/billing-period-list.component'),
    resolve: { pagination: billingPeriodListResolver },
  },
  {
    path: 'billing-period/new',
    loadComponent: () => import('./billing-period/features/billing-period-detail.component'),
    data: { mode: 'new' },
    resolve: { init: billingPeriodNewResolver },
  },
  {
    path: 'billing-period/edit/:id',
    loadComponent: () => import('./billing-period/features/billing-period-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: billingPeriodDetailResolver },
  },
  {
    path: 'invoice',
    loadComponent: () => import('./invoice/features/invoice-list.component'),
    resolve: { pagination: invoiceListResolver },
  },
  {
    path: 'invoice/new',
    loadComponent: () => import('./invoice/features/invoice-detail.component'),
    data: { mode: 'new' },
    resolve: { init: invoiceNewResolver },
  },
  {
    path: 'invoice/edit/:id',
    loadComponent: () => import('./invoice/features/invoice-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: invoiceDetailResolver },
  },
  {
    path: 'invoice-line',
    loadComponent: () => import('./invoice-line/features/invoice-line-list.component'),
    resolve: { pagination: invoiceLineListResolver },
  },
  {
    path: 'invoice-line/new',
    loadComponent: () => import('./invoice-line/features/invoice-line-detail.component'),
    data: { mode: 'new' },
    resolve: { init: invoiceLineNewResolver },
  },
  {
    path: 'invoice-line/edit/:id',
    loadComponent: () => import('./invoice-line/features/invoice-line-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: invoiceLineDetailResolver },
  },
  {
    path: 'remittance',
    loadComponent: () => import('./remittance/features/remittance-list.component'),
    resolve: { pagination: remittanceListResolver },
  },
  {
    path: 'remittance/new',
    loadComponent: () => import('./remittance/features/remittance-detail.component'),
    data: { mode: 'new' },
    resolve: { init: remittanceNewResolver },
  },
  {
    path: 'remittance/edit/:id',
    loadComponent: () => import('./remittance/features/remittance-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: remittanceDetailResolver },
  },
];
