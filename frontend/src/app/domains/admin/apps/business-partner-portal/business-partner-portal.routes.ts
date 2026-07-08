/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal
 */
import type { Routes } from '@angular/router';
import {
  businessPartnerDetailResolver,
  businessPartnerListResolver,
  businessPartnerNewResolver,
} from './business-partner/data-access/business-partner.resolvers';
import {
  partnerContactDetailResolver,
  partnerContactListResolver,
  partnerContactNewResolver,
} from './partner-contact/data-access/partner-contact.resolvers';
import {
  paymentCollectionModeDetailResolver,
  paymentCollectionModeListResolver,
  paymentCollectionModeNewResolver,
} from './payment-collection-mode/data-access/payment-collection-mode.resolvers';
import {
  paymentModeDetailResolver,
  paymentModeListResolver,
  paymentModeNewResolver,
} from './payment-mode/data-access/payment-mode.resolvers';
import {
  purchaseInvoiceHeaderDetailResolver,
  purchaseInvoiceHeaderListResolver,
  purchaseInvoiceHeaderNewResolver,
} from './purchase-invoice-header/data-access/purchase-invoice-header.resolvers';
import {
  purchaseInvoicePositionDetailResolver,
  purchaseInvoicePositionListResolver,
  purchaseInvoicePositionNewResolver,
} from './purchase-invoice-position/data-access/purchase-invoice-position.resolvers';
import {
  salesInvoiceHeaderDetailResolver,
  salesInvoiceHeaderListResolver,
  salesInvoiceHeaderNewResolver,
} from './sales-invoice-header/data-access/sales-invoice-header.resolvers';
import {
  salesInvoicePositionDetailResolver,
  salesInvoicePositionListResolver,
  salesInvoicePositionNewResolver,
} from './sales-invoice-position/data-access/sales-invoice-position.resolvers';
import {
  supplierDocumentDetailResolver,
  supplierDocumentListResolver,
  supplierDocumentNewResolver,
} from './supplier-document/data-access/supplier-document.resolvers';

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
    path: 'partner-contact',
    loadComponent: () => import('./partner-contact/features/partner-contact-list.component'),
    resolve: { pagination: partnerContactListResolver },
  },
  {
    path: 'partner-contact/new',
    loadComponent: () => import('./partner-contact/features/partner-contact-detail.component'),
    data: { mode: 'new' },
    resolve: { init: partnerContactNewResolver },
  },
  {
    path: 'partner-contact/edit/:id',
    loadComponent: () => import('./partner-contact/features/partner-contact-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: partnerContactDetailResolver },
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
    path: 'purchase-invoice-position',
    loadComponent: () =>
      import('./purchase-invoice-position/features/purchase-invoice-position-list.component'),
    resolve: { pagination: purchaseInvoicePositionListResolver },
  },
  {
    path: 'purchase-invoice-position/new',
    loadComponent: () =>
      import('./purchase-invoice-position/features/purchase-invoice-position-detail.component'),
    data: { mode: 'new' },
    resolve: { init: purchaseInvoicePositionNewResolver },
  },
  {
    path: 'purchase-invoice-position/edit/:id',
    loadComponent: () =>
      import('./purchase-invoice-position/features/purchase-invoice-position-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: purchaseInvoicePositionDetailResolver },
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
    path: 'sales-invoice-position',
    loadComponent: () =>
      import('./sales-invoice-position/features/sales-invoice-position-list.component'),
    resolve: { pagination: salesInvoicePositionListResolver },
  },
  {
    path: 'sales-invoice-position/new',
    loadComponent: () =>
      import('./sales-invoice-position/features/sales-invoice-position-detail.component'),
    data: { mode: 'new' },
    resolve: { init: salesInvoicePositionNewResolver },
  },
  {
    path: 'sales-invoice-position/edit/:id',
    loadComponent: () =>
      import('./sales-invoice-position/features/sales-invoice-position-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: salesInvoicePositionDetailResolver },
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
];
