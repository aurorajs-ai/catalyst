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
  BusinessPartnerPortalDrizzleExtractionFieldRepository,
  BusinessPartnerPortalExtractionFieldHandlers,
  BusinessPartnerPortalExtractionFieldServices,
} from './extraction-field/index.js';
import {
  BusinessPartnerPortalDrizzleExtractionTemplateFieldRepository,
  BusinessPartnerPortalExtractionTemplateFieldHandlers,
  BusinessPartnerPortalExtractionTemplateFieldServices,
} from './extraction-template-field/index.js';
import {
  BusinessPartnerPortalDrizzleLegalEntityContactRepository,
  BusinessPartnerPortalLegalEntityContactHandlers,
  BusinessPartnerPortalLegalEntityContactServices,
} from './legal-entity-contact/index.js';
import {
  BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository,
  BusinessPartnerPortalLegalEntityExtractionFieldHandlers,
  BusinessPartnerPortalLegalEntityExtractionFieldServices,
} from './legal-entity-extraction-field/index.js';
import {
  BusinessPartnerPortalDrizzleLegalEntityCustomFieldValueRepository,
  BusinessPartnerPortalDrizzleLegalEntityRepository,
  BusinessPartnerPortalLegalEntityHandlers,
  BusinessPartnerPortalLegalEntityServices,
} from './legal-entity/index.js';
import {
  BusinessPartnerPortalDrizzlePartnerAddressRepository,
  BusinessPartnerPortalPartnerAddressHandlers,
  BusinessPartnerPortalPartnerAddressServices,
} from './partner-address/index.js';
import {
  BusinessPartnerPortalDrizzlePartnerContactRepository,
  BusinessPartnerPortalPartnerContactHandlers,
  BusinessPartnerPortalPartnerContactServices,
} from './partner-contact/index.js';
import {
  BusinessPartnerPortalDrizzlePartnerExtractionFieldRepository,
  BusinessPartnerPortalPartnerExtractionFieldHandlers,
  BusinessPartnerPortalPartnerExtractionFieldServices,
} from './partner-extraction-field/index.js';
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
  BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderCustomFieldValueRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
  BusinessPartnerPortalPurchaseInvoiceHeaderHandlers,
  BusinessPartnerPortalPurchaseInvoiceHeaderServices,
} from './purchase-invoice-header/index.js';
import {
  BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository,
  BusinessPartnerPortalPurchaseInvoicePositionTaxHandlers,
  BusinessPartnerPortalPurchaseInvoicePositionTaxServices,
} from './purchase-invoice-position-tax/index.js';
import {
  BusinessPartnerPortalDrizzlePurchaseInvoicePositionCustomFieldValueRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository,
  BusinessPartnerPortalPurchaseInvoicePositionHandlers,
  BusinessPartnerPortalPurchaseInvoicePositionServices,
} from './purchase-invoice-position/index.js';
import {
  BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository,
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdownHandlers,
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdownServices,
} from './purchase-invoice-tax-breakdown/index.js';
import {
  BusinessPartnerPortalDrizzlePurchaseInvoiceTraceRepository,
  BusinessPartnerPortalPurchaseInvoiceTraceHandlers,
  BusinessPartnerPortalPurchaseInvoiceTraceServices,
} from './purchase-invoice-trace/index.js';
import {
  BusinessPartnerPortalDrizzleSupplierDocumentRepository,
  BusinessPartnerPortalSupplierDocumentHandlers,
  BusinessPartnerPortalSupplierDocumentServices,
} from './supplier-document/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal
 */
export const BusinessPartnerPortalHandlers = [
  ...BusinessPartnerPortalBusinessPartnerHandlers,
  ...BusinessPartnerPortalPartnerContactHandlers,
  ...BusinessPartnerPortalSupplierDocumentHandlers,
  ...BusinessPartnerPortalPurchaseInvoiceHeaderHandlers,
  ...BusinessPartnerPortalPurchaseInvoicePositionHandlers,
  ...BusinessPartnerPortalLegalEntityHandlers,
  ...BusinessPartnerPortalBusinessPartnerLegalEntityHandlers,
  ...BusinessPartnerPortalLegalEntityContactHandlers,
  ...BusinessPartnerPortalPaymentMethodHandlers,
  ...BusinessPartnerPortalPartnerPaymentMethodHandlers,
  ...BusinessPartnerPortalPurchaseInvoicePositionTaxHandlers,
  ...BusinessPartnerPortalPurchaseInvoiceTaxBreakdownHandlers,
  ...BusinessPartnerPortalPurchaseInvoiceTraceHandlers,
  ...BusinessPartnerPortalPartnerAddressHandlers,
  ...BusinessPartnerPortalExtractionFieldHandlers,
  ...BusinessPartnerPortalExtractionTemplateFieldHandlers,
  ...BusinessPartnerPortalLegalEntityExtractionFieldHandlers,
  ...BusinessPartnerPortalPartnerExtractionFieldHandlers,
];
export const BusinessPartnerPortalServices = [
  ...BusinessPartnerPortalBusinessPartnerServices,
  ...BusinessPartnerPortalPartnerContactServices,
  ...BusinessPartnerPortalSupplierDocumentServices,
  ...BusinessPartnerPortalPurchaseInvoiceHeaderServices,
  ...BusinessPartnerPortalPurchaseInvoicePositionServices,
  ...BusinessPartnerPortalLegalEntityServices,
  ...BusinessPartnerPortalBusinessPartnerLegalEntityServices,
  ...BusinessPartnerPortalLegalEntityContactServices,
  ...BusinessPartnerPortalPaymentMethodServices,
  ...BusinessPartnerPortalPartnerPaymentMethodServices,
  ...BusinessPartnerPortalPurchaseInvoicePositionTaxServices,
  ...BusinessPartnerPortalPurchaseInvoiceTaxBreakdownServices,
  ...BusinessPartnerPortalPurchaseInvoiceTraceServices,
  ...BusinessPartnerPortalPartnerAddressServices,
  ...BusinessPartnerPortalExtractionFieldServices,
  ...BusinessPartnerPortalExtractionTemplateFieldServices,
  ...BusinessPartnerPortalLegalEntityExtractionFieldServices,
  ...BusinessPartnerPortalPartnerExtractionFieldServices,
];
export const BusinessPartnerPortalRepositories = [
  BusinessPartnerPortalDrizzleBusinessPartnerRepository,
  BusinessPartnerPortalDrizzlePartnerContactRepository,
  BusinessPartnerPortalDrizzleSupplierDocumentRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository,
  BusinessPartnerPortalDrizzleLegalEntityRepository,
  BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository,
  BusinessPartnerPortalDrizzleLegalEntityContactRepository,
  BusinessPartnerPortalDrizzlePaymentMethodRepository,
  BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoiceTraceRepository,
  BusinessPartnerPortalDrizzlePartnerAddressRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderCustomFieldValueRepository,
  BusinessPartnerPortalDrizzlePurchaseInvoicePositionCustomFieldValueRepository,
  BusinessPartnerPortalDrizzleExtractionFieldRepository,
  BusinessPartnerPortalDrizzleExtractionTemplateFieldRepository,
  BusinessPartnerPortalDrizzleLegalEntityExtractionFieldRepository,
  BusinessPartnerPortalDrizzlePartnerExtractionFieldRepository,
  BusinessPartnerPortalDrizzleLegalEntityCustomFieldValueRepository,
];
