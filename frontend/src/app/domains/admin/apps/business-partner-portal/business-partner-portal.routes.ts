/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal
 */
import type { Routes } from '@angular/router';
import {
  businessPartnerDetailResolver,
  businessPartnerListResolver,
  businessPartnerNewResolver,
} from './business-partner/data-access';
import {
  fiscalPositionDetailResolver,
  fiscalPositionListResolver,
  fiscalPositionNewResolver,
} from './fiscal-position/data-access';
import { legalEntityContactListResolver } from './legal-entity-contact/data-access';
import {
  legalEntityDetailResolver,
  legalEntityListResolver,
  legalEntityNewResolver,
} from './legal-entity/data-access';
import {
  paymentCollectionModeDetailResolver,
  paymentCollectionModeListResolver,
  paymentCollectionModeNewResolver,
} from './payment-collection-mode/data-access';
import {
  paymentModeDetailResolver,
  paymentModeListResolver,
  paymentModeNewResolver,
} from './payment-mode/data-access';
import {
  purchaseInvoiceHeaderDetailResolver,
  purchaseInvoiceHeaderListResolver,
  purchaseInvoiceHeaderNewResolver,
} from './purchase-invoice-header/data-access';
import {
  salesInvoiceHeaderDetailResolver,
  salesInvoiceHeaderListResolver,
  salesInvoiceHeaderNewResolver,
} from './sales-invoice-header/data-access';
import {
  supplierDocumentDetailResolver,
  supplierDocumentListResolver,
  supplierDocumentNewResolver,
} from './supplier-document/data-access';
import {
  taxGroupDetailResolver,
  taxGroupListResolver,
  taxGroupNewResolver,
} from './tax-group/data-access';
import { taxDetailResolver, taxListResolver, taxNewResolver } from './tax/data-access';

export const businessPartnerPortalRoutes: Routes = [
  {
    path: 'payment-mode',
    loadComponent: () => import('./payment-mode/features/payment-mode-list.component'),
    resolve: { pagination: paymentModeListResolver },
  },
  {
    path: 'payment-mode/new',
    loadComponent: () => import('./payment-mode/features/payment-mode-detail.component'),
    data: { mode: 'new' },
    resolve: { init: paymentModeNewResolver },
  },
  {
    path: 'payment-mode/edit/:id',
    loadComponent: () => import('./payment-mode/features/payment-mode-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: paymentModeDetailResolver },
  },
  {
    path: 'payment-collection-mode',
    loadComponent: () =>
      import('./payment-collection-mode/features/payment-collection-mode-list.component'),
    resolve: { pagination: paymentCollectionModeListResolver },
  },
  {
    path: 'payment-collection-mode/new',
    loadComponent: () =>
      import('./payment-collection-mode/features/payment-collection-mode-detail.component'),
    data: { mode: 'new' },
    resolve: { init: paymentCollectionModeNewResolver },
  },
  {
    path: 'payment-collection-mode/edit/:id',
    loadComponent: () =>
      import('./payment-collection-mode/features/payment-collection-mode-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: paymentCollectionModeDetailResolver },
  },
  {
    path: 'supplier-document',
    loadComponent: () => import('./supplier-document/features/supplier-document-list.component'),
    resolve: { pagination: supplierDocumentListResolver },
  },
  {
    path: 'supplier-document/new',
    loadComponent: () => import('./supplier-document/features/supplier-document-detail.component'),
    data: { mode: 'new' },
    resolve: { init: supplierDocumentNewResolver },
  },
  {
    path: 'supplier-document/edit/:id',
    loadComponent: () => import('./supplier-document/features/supplier-document-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: supplierDocumentDetailResolver },
  },
  {
    path: 'purchase-invoice-header',
    loadComponent: () =>
      import('./purchase-invoice-header/features/purchase-invoice-header-list.component'),
    resolve: { pagination: purchaseInvoiceHeaderListResolver },
  },
  {
    path: 'purchase-invoice-header/new',
    loadComponent: () =>
      import('./purchase-invoice-header/features/purchase-invoice-header-detail.component'),
    data: { mode: 'new' },
    resolve: { init: purchaseInvoiceHeaderNewResolver },
  },
  {
    path: 'purchase-invoice-header/edit/:id',
    loadComponent: () =>
      import('./purchase-invoice-header/features/purchase-invoice-header-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: purchaseInvoiceHeaderDetailResolver },
  },
  {
    path: 'sales-invoice-header',
    loadComponent: () =>
      import('./sales-invoice-header/features/sales-invoice-header-list.component'),
    resolve: { pagination: salesInvoiceHeaderListResolver },
  },
  {
    path: 'sales-invoice-header/new',
    loadComponent: () =>
      import('./sales-invoice-header/features/sales-invoice-header-detail.component'),
    data: { mode: 'new' },
    resolve: { init: salesInvoiceHeaderNewResolver },
  },
  {
    path: 'sales-invoice-header/edit/:id',
    loadComponent: () =>
      import('./sales-invoice-header/features/sales-invoice-header-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: salesInvoiceHeaderDetailResolver },
  },
  {
    path: 'business-partner',
    loadComponent: () => import('./business-partner/features/business-partner-list.component'),
    resolve: { pagination: businessPartnerListResolver },
  },
  {
    path: 'business-partner/new',
    loadComponent: () => import('./business-partner/features/business-partner-detail.component'),
    data: { mode: 'new' },
    resolve: { init: businessPartnerNewResolver },
  },
  {
    path: 'business-partner/edit/:id',
    loadComponent: () => import('./business-partner/features/business-partner-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: businessPartnerDetailResolver },
  },
  {
    path: 'legal-entity',
    loadComponent: () => import('./legal-entity/features/legal-entity-list.component'),
    resolve: { pagination: legalEntityListResolver },
  },
  {
    path: 'legal-entity/new',
    loadComponent: () => import('./legal-entity/features/legal-entity-detail.component'),
    data: { mode: 'new' },
    resolve: { init: legalEntityNewResolver },
  },
  {
    path: 'legal-entity/edit/:id',
    loadComponent: () => import('./legal-entity/features/legal-entity-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: legalEntityDetailResolver },
  },
  {
    path: 'legal-entity-contact',
    loadComponent: () =>
      import('./legal-entity-contact/features/legal-entity-contact-list.component'),
    resolve: { pagination: legalEntityContactListResolver },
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
  {
    path: 'fiscal-position',
    loadComponent: () => import('./fiscal-position/features/fiscal-position-list.component'),
    resolve: { pagination: fiscalPositionListResolver },
  },
  {
    path: 'fiscal-position/new',
    loadComponent: () => import('./fiscal-position/features/fiscal-position-detail.component'),
    data: { mode: 'new' },
    resolve: { init: fiscalPositionNewResolver },
  },
  {
    path: 'fiscal-position/edit/:id',
    loadComponent: () => import('./fiscal-position/features/fiscal-position-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: fiscalPositionDetailResolver },
  },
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
];
