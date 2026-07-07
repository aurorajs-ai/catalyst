import {
  BusinessPartnerPortalBusinessPartnerHandlers,
  BusinessPartnerPortalBusinessPartnerServices,
  BusinessPartnerPortalDrizzleBusinessPartnerRepository,
} from './business-partner';
import {
  BusinessPartnerPortalDrizzlePartnerContactRepository,
  BusinessPartnerPortalPartnerContactHandlers,
  BusinessPartnerPortalPartnerContactServices,
} from './partner-contact';
import {
  BusinessPartnerPortalDrizzlePaymentCollectionModeRepository,
  BusinessPartnerPortalPaymentCollectionModeHandlers,
  BusinessPartnerPortalPaymentCollectionModeServices,
} from './payment-collection-mode';
import {
  BusinessPartnerPortalDrizzlePaymentModeRepository,
  BusinessPartnerPortalPaymentModeHandlers,
  BusinessPartnerPortalPaymentModeServices,
} from './payment-mode';
import {
  BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
  BusinessPartnerPortalPurchaseInvoiceHeaderHandlers,
  BusinessPartnerPortalPurchaseInvoiceHeaderServices,
} from './purchase-invoice-header';
import {
  BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository,
  BusinessPartnerPortalPurchaseInvoicePositionHandlers,
  BusinessPartnerPortalPurchaseInvoicePositionServices,
} from './purchase-invoice-position';
import {
  BusinessPartnerPortalDrizzleSalesInvoiceHeaderRepository,
  BusinessPartnerPortalSalesInvoiceHeaderHandlers,
  BusinessPartnerPortalSalesInvoiceHeaderServices,
} from './sales-invoice-header';
import {
  BusinessPartnerPortalDrizzleSalesInvoicePositionRepository,
  BusinessPartnerPortalSalesInvoicePositionHandlers,
  BusinessPartnerPortalSalesInvoicePositionServices,
} from './sales-invoice-position';
import {
  BusinessPartnerPortalDrizzleSupplierDocumentRepository,
  BusinessPartnerPortalSupplierDocumentHandlers,
  BusinessPartnerPortalSupplierDocumentServices,
} from './supplier-document';

/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal
 */
export const BusinessPartnerPortalHandlers = [
  ...BusinessPartnerPortalPaymentModeHandlers,
  ...BusinessPartnerPortalBusinessPartnerHandlers,
  ...BusinessPartnerPortalPartnerContactHandlers,
  ...BusinessPartnerPortalPaymentCollectionModeHandlers,
  ...BusinessPartnerPortalSupplierDocumentHandlers,
  ...BusinessPartnerPortalPurchaseInvoiceHeaderHandlers,
  ...BusinessPartnerPortalPurchaseInvoicePositionHandlers,
  ...BusinessPartnerPortalSalesInvoiceHeaderHandlers,
  ...BusinessPartnerPortalSalesInvoicePositionHandlers,
];
export const BusinessPartnerPortalServices = [
  ...BusinessPartnerPortalPaymentModeServices,
  ...BusinessPartnerPortalBusinessPartnerServices,
  ...BusinessPartnerPortalPartnerContactServices,
  ...BusinessPartnerPortalPaymentCollectionModeServices,
  ...BusinessPartnerPortalSupplierDocumentServices,
  ...BusinessPartnerPortalPurchaseInvoiceHeaderServices,
  ...BusinessPartnerPortalPurchaseInvoicePositionServices,
  ...BusinessPartnerPortalSalesInvoiceHeaderServices,
  ...BusinessPartnerPortalSalesInvoicePositionServices,
];
export const BusinessPartnerPortalRepositories = [
  BusinessPartnerPortalDrizzlePaymentModeRepository,
  BusinessPartnerPortalDrizzleBusinessPartnerRepository,
  BusinessPartnerPortalDrizzlePartnerContactRepository,
  BusinessPartnerPortalDrizzlePaymentCollectionModeRepository,
  BusinessPartnerPortalDrizzleSupplierDocumentRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository,
  BusinessPartnerPortalDrizzleSalesInvoiceHeaderRepository,
  BusinessPartnerPortalDrizzleSalesInvoicePositionRepository,
];
