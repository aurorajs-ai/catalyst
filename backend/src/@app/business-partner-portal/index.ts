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
  BusinessPartnerPortalDrizzleFiscalPositionRepository,
  BusinessPartnerPortalFiscalPositionHandlers,
  BusinessPartnerPortalFiscalPositionServices,
} from './fiscal-position/index.js';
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
  BusinessPartnerPortalDrizzlePaymentCollectionModeRepository,
  BusinessPartnerPortalPaymentCollectionModeHandlers,
  BusinessPartnerPortalPaymentCollectionModeServices,
} from './payment-collection-mode/index.js';
import {
  BusinessPartnerPortalDrizzlePaymentModeRepository,
  BusinessPartnerPortalPaymentModeHandlers,
  BusinessPartnerPortalPaymentModeServices,
} from './payment-mode/index.js';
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
import {
  BusinessPartnerPortalDrizzleTaxFiscalPositionRepository,
  BusinessPartnerPortalTaxFiscalPositionHandlers,
  BusinessPartnerPortalTaxFiscalPositionServices,
} from './tax-fiscal-position/index.js';
import {
  BusinessPartnerPortalDrizzleTaxGroupRepository,
  BusinessPartnerPortalTaxGroupHandlers,
  BusinessPartnerPortalTaxGroupServices,
} from './tax-group/index.js';
import {
  BusinessPartnerPortalDrizzleTaxRepository,
  BusinessPartnerPortalTaxHandlers,
  BusinessPartnerPortalTaxServices,
} from './tax/index.js';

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
  ...BusinessPartnerPortalLegalEntityHandlers,
  ...BusinessPartnerPortalBusinessPartnerLegalEntityHandlers,
  ...BusinessPartnerPortalLegalEntityContactHandlers,
  ...BusinessPartnerPortalTaxHandlers,
  ...BusinessPartnerPortalFiscalPositionHandlers,
  ...BusinessPartnerPortalTaxFiscalPositionHandlers,
  ...BusinessPartnerPortalTaxGroupHandlers,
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
  ...BusinessPartnerPortalLegalEntityServices,
  ...BusinessPartnerPortalBusinessPartnerLegalEntityServices,
  ...BusinessPartnerPortalLegalEntityContactServices,
  ...BusinessPartnerPortalTaxServices,
  ...BusinessPartnerPortalFiscalPositionServices,
  ...BusinessPartnerPortalTaxFiscalPositionServices,
  ...BusinessPartnerPortalTaxGroupServices,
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
  BusinessPartnerPortalDrizzleLegalEntityRepository,
  BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository,
  BusinessPartnerPortalDrizzleLegalEntityContactRepository,
  BusinessPartnerPortalDrizzleTaxRepository,
  BusinessPartnerPortalDrizzleFiscalPositionRepository,
  BusinessPartnerPortalDrizzleTaxFiscalPositionRepository,
  BusinessPartnerPortalDrizzleTaxGroupRepository,
];
