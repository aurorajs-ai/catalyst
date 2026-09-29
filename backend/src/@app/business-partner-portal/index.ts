import {
  BusinessPartnerPortalBusinessPartnerLegalEntityHandlers,
  BusinessPartnerPortalBusinessPartnerLegalEntityServices,
  BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository,
} from './business-partner-legal-entity/index.js';
import {
  BusinessPartnerPortalBusinessPartnerHandlers,
  BusinessPartnerPortalBusinessPartnerServices,
  BusinessPartnerPortalDrizzleBusinessPartnerRepository,
} from './business-partner/index.js';
import {
  BusinessPartnerPortalDrizzleLegalEntityContactRepository,
  BusinessPartnerPortalLegalEntityContactHandlers,
  BusinessPartnerPortalLegalEntityContactServices,
} from './legal-entity-contact/index.js';
import {
  BusinessPartnerPortalDrizzleLegalEntityRepository,
  BusinessPartnerPortalLegalEntityHandlers,
  BusinessPartnerPortalLegalEntityServices,
} from './legal-entity/index.js';
import {
  BusinessPartnerPortalDrizzlePartnerContactRepository,
  BusinessPartnerPortalPartnerContactHandlers,
  BusinessPartnerPortalPartnerContactServices,
} from './partner-contact/index.js';
import {
  BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository,
  BusinessPartnerPortalPartnerPaymentMethodHandlers,
  BusinessPartnerPortalPartnerPaymentMethodServices,
} from './partner-payment-method/index.js';
import {
  BusinessPartnerPortalDrizzlePaymentMethodRepository,
  BusinessPartnerPortalPaymentMethodHandlers,
  BusinessPartnerPortalPaymentMethodServices,
} from './payment-method/index.js';
import {
  BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
  BusinessPartnerPortalPurchaseInvoiceHeaderHandlers,
  BusinessPartnerPortalPurchaseInvoiceHeaderServices,
} from './purchase-invoice-header/index.js';
import {
  BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository,
  BusinessPartnerPortalPurchaseInvoicePositionHandlers,
  BusinessPartnerPortalPurchaseInvoicePositionServices,
} from './purchase-invoice-position/index.js';
import {
  BusinessPartnerPortalDrizzleSalesInvoiceHeaderRepository,
  BusinessPartnerPortalSalesInvoiceHeaderHandlers,
  BusinessPartnerPortalSalesInvoiceHeaderServices,
} from './sales-invoice-header/index.js';
import {
  BusinessPartnerPortalDrizzleSalesInvoicePositionRepository,
  BusinessPartnerPortalSalesInvoicePositionHandlers,
  BusinessPartnerPortalSalesInvoicePositionServices,
} from './sales-invoice-position/index.js';
import {
  BusinessPartnerPortalDrizzleSupplierDocumentRepository,
  BusinessPartnerPortalSupplierDocumentHandlers,
  BusinessPartnerPortalSupplierDocumentServices,
} from './supplier-document/index.js';

/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal
 */
export const BusinessPartnerPortalHandlers = [
  ...BusinessPartnerPortalBusinessPartnerHandlers,
  ...BusinessPartnerPortalPartnerContactHandlers,
  ...BusinessPartnerPortalSupplierDocumentHandlers,
  ...BusinessPartnerPortalPurchaseInvoiceHeaderHandlers,
  ...BusinessPartnerPortalPurchaseInvoicePositionHandlers,
  ...BusinessPartnerPortalSalesInvoiceHeaderHandlers,
  ...BusinessPartnerPortalSalesInvoicePositionHandlers,
  ...BusinessPartnerPortalLegalEntityHandlers,
  ...BusinessPartnerPortalBusinessPartnerLegalEntityHandlers,
  ...BusinessPartnerPortalLegalEntityContactHandlers,
  ...BusinessPartnerPortalPaymentMethodHandlers,
  ...BusinessPartnerPortalPartnerPaymentMethodHandlers,
];
export const BusinessPartnerPortalServices = [
  ...BusinessPartnerPortalBusinessPartnerServices,
  ...BusinessPartnerPortalPartnerContactServices,
  ...BusinessPartnerPortalSupplierDocumentServices,
  ...BusinessPartnerPortalPurchaseInvoiceHeaderServices,
  ...BusinessPartnerPortalPurchaseInvoicePositionServices,
  ...BusinessPartnerPortalSalesInvoiceHeaderServices,
  ...BusinessPartnerPortalSalesInvoicePositionServices,
  ...BusinessPartnerPortalLegalEntityServices,
  ...BusinessPartnerPortalBusinessPartnerLegalEntityServices,
  ...BusinessPartnerPortalLegalEntityContactServices,
  ...BusinessPartnerPortalPaymentMethodServices,
  ...BusinessPartnerPortalPartnerPaymentMethodServices,
];
export const BusinessPartnerPortalRepositories = [
  BusinessPartnerPortalDrizzleBusinessPartnerRepository,
  BusinessPartnerPortalDrizzlePartnerContactRepository,
  BusinessPartnerPortalDrizzleSupplierDocumentRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository,
  BusinessPartnerPortalDrizzleSalesInvoiceHeaderRepository,
  BusinessPartnerPortalDrizzleSalesInvoicePositionRepository,
  BusinessPartnerPortalDrizzleLegalEntityRepository,
  BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository,
  BusinessPartnerPortalDrizzleLegalEntityContactRepository,
  BusinessPartnerPortalDrizzlePaymentMethodRepository,
  BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository,
];
