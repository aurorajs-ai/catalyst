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
import { extractionFieldListResolver } from './extraction-field/data-access';
import { extractionTemplateFieldListResolver } from './extraction-template-field/data-access';
import { legalEntityContactListResolver } from './legal-entity-contact/data-access';
import { legalEntityExtractionFieldListResolver } from './legal-entity-extraction-field/data-access';
import {
  legalEntityDetailResolver,
  legalEntityListResolver,
  legalEntityNewResolver,
} from './legal-entity/data-access';
import { partnerExtractionFieldListResolver } from './partner-extraction-field/data-access';
import {
  partnerPaymentMethodDetailResolver,
  partnerPaymentMethodListResolver,
  partnerPaymentMethodNewResolver,
} from './partner-payment-method/data-access';
import {
  paymentMethodDetailResolver,
  paymentMethodListResolver,
  paymentMethodNewResolver,
} from './payment-method/data-access';
import {
  purchaseInvoiceHeaderDetailResolver,
  purchaseInvoiceHeaderListResolver,
} from './purchase-invoice-header/data-access';
import {
  supplierDocumentDetailResolver,
  supplierDocumentListResolver,
  supplierDocumentNewResolver,
} from './supplier-document/data-access';

export const businessPartnerPortalRoutes: Routes = [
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
    path: 'purchase-invoice-header/edit/:id',
    loadComponent: () =>
      import('./purchase-invoice-header/features/purchase-invoice-header-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: purchaseInvoiceHeaderDetailResolver },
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
    path: 'payment-method',
    loadComponent: () => import('./payment-method/features/payment-method-list.component'),
    resolve: { pagination: paymentMethodListResolver },
  },
  {
    path: 'payment-method/new',
    loadComponent: () => import('./payment-method/features/payment-method-detail.component'),
    data: { mode: 'new' },
    resolve: { init: paymentMethodNewResolver },
  },
  {
    path: 'payment-method/edit/:id',
    loadComponent: () => import('./payment-method/features/payment-method-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: paymentMethodDetailResolver },
  },
  {
    path: 'partner-payment-method',
    loadComponent: () =>
      import('./partner-payment-method/features/partner-payment-method-list.component'),
    resolve: { pagination: partnerPaymentMethodListResolver },
  },
  {
    path: 'partner-payment-method/new',
    loadComponent: () =>
      import('./partner-payment-method/features/partner-payment-method-detail.component'),
    data: { mode: 'new' },
    resolve: { init: partnerPaymentMethodNewResolver },
  },
  {
    path: 'partner-payment-method/edit/:id',
    loadComponent: () =>
      import('./partner-payment-method/features/partner-payment-method-detail.component'),
    data: { mode: 'edit' },
    resolve: { item: partnerPaymentMethodDetailResolver },
  },
  {
    path: 'extraction-field',
    loadComponent: () => import('./extraction-field/features/extraction-field-list.component'),
    resolve: { pagination: extractionFieldListResolver },
  },
  {
    path: 'extraction-template-field',
    loadComponent: () =>
      import('./extraction-template-field/features/extraction-template-field-list.component'),
    resolve: { pagination: extractionTemplateFieldListResolver },
  },
  {
    path: 'legal-entity-extraction-field',
    loadComponent: () =>
      import('./legal-entity-extraction-field/features/legal-entity-extraction-field-list.component'),
    resolve: { pagination: legalEntityExtractionFieldListResolver },
  },
  {
    path: 'partner-extraction-field',
    loadComponent: () =>
      import('./partner-extraction-field/features/partner-extraction-field-list.component'),
    resolve: { pagination: partnerExtractionFieldListResolver },
  },
];
