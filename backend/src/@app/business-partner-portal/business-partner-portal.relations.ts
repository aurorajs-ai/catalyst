/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal
 */
import { businessPartnerPortalBusinessPartnerLegalEntityTable } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { businessPartnerPortalBusinessPartnerTable } from '@app/business-partner-portal/business-partner/index.js';
import { businessPartnerPortalExtractionFieldTable } from '@app/business-partner-portal/extraction-field/index.js';
import { businessPartnerPortalExtractionTemplateFieldTable } from '@app/business-partner-portal/extraction-template-field/index.js';
import { businessPartnerPortalLegalEntityContactTable } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { businessPartnerPortalLegalEntityExtractionFieldTable } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import {
  businessPartnerPortalLegalEntityCustomFieldValueTable,
  businessPartnerPortalLegalEntityTable,
} from '@app/business-partner-portal/legal-entity/index.js';
import { businessPartnerPortalPartnerAddressTable } from '@app/business-partner-portal/partner-address/index.js';
import { businessPartnerPortalPartnerContactTable } from '@app/business-partner-portal/partner-contact/index.js';
import { businessPartnerPortalPartnerExtractionFieldTable } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { businessPartnerPortalPartnerPaymentMethodTable } from '@app/business-partner-portal/partner-payment-method/index.js';
import { businessPartnerPortalPaymentMethodTable } from '@app/business-partner-portal/payment-method/index.js';
import {
  businessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueTable,
  businessPartnerPortalPurchaseInvoiceHeaderTable,
} from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { businessPartnerPortalPurchaseInvoicePositionTaxTable } from '@app/business-partner-portal/purchase-invoice-position-tax/index.js';
import {
  businessPartnerPortalPurchaseInvoicePositionCustomFieldValueTable,
  businessPartnerPortalPurchaseInvoicePositionTable,
} from '@app/business-partner-portal/purchase-invoice-position/index.js';
import { businessPartnerPortalPurchaseInvoiceTaxBreakdownTable } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { businessPartnerPortalPurchaseInvoiceTraceTable } from '@app/business-partner-portal/purchase-invoice-trace/index.js';
import { businessPartnerPortalSupplierDocumentTable } from '@app/business-partner-portal/supplier-document/index.js';
import { defineRelations } from 'drizzle-orm';

export const businessPartnerPortalSchema = {
  businessPartnerPortalBusinessPartner: businessPartnerPortalBusinessPartnerTable,
  businessPartnerPortalPartnerContact: businessPartnerPortalPartnerContactTable,
  businessPartnerPortalSupplierDocument: businessPartnerPortalSupplierDocumentTable,
  businessPartnerPortalPurchaseInvoiceHeader: businessPartnerPortalPurchaseInvoiceHeaderTable,
  businessPartnerPortalPurchaseInvoicePosition: businessPartnerPortalPurchaseInvoicePositionTable,
  businessPartnerPortalLegalEntity: businessPartnerPortalLegalEntityTable,
  businessPartnerPortalBusinessPartnerLegalEntity:
    businessPartnerPortalBusinessPartnerLegalEntityTable,
  businessPartnerPortalLegalEntityContact: businessPartnerPortalLegalEntityContactTable,
  businessPartnerPortalPaymentMethod: businessPartnerPortalPaymentMethodTable,
  businessPartnerPortalPartnerPaymentMethod: businessPartnerPortalPartnerPaymentMethodTable,
  businessPartnerPortalPurchaseInvoicePositionTax:
    businessPartnerPortalPurchaseInvoicePositionTaxTable,
  businessPartnerPortalPurchaseInvoiceTaxBreakdown:
    businessPartnerPortalPurchaseInvoiceTaxBreakdownTable,
  businessPartnerPortalPurchaseInvoiceTrace: businessPartnerPortalPurchaseInvoiceTraceTable,
  businessPartnerPortalPartnerAddress: businessPartnerPortalPartnerAddressTable,
  businessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue:
    businessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueTable,
  businessPartnerPortalPurchaseInvoicePositionCustomFieldValue:
    businessPartnerPortalPurchaseInvoicePositionCustomFieldValueTable,
  businessPartnerPortalExtractionField: businessPartnerPortalExtractionFieldTable,
  businessPartnerPortalExtractionTemplateField: businessPartnerPortalExtractionTemplateFieldTable,
  businessPartnerPortalLegalEntityExtractionField:
    businessPartnerPortalLegalEntityExtractionFieldTable,
  businessPartnerPortalPartnerExtractionField: businessPartnerPortalPartnerExtractionFieldTable,
  businessPartnerPortalLegalEntityCustomFieldValue:
    businessPartnerPortalLegalEntityCustomFieldValueTable,
};

export const businessPartnerPortalRelations = defineRelations(businessPartnerPortalSchema, (r) => ({
  businessPartnerPortalBusinessPartner: {
    contacts: r.many.businessPartnerPortalPartnerContact({
      from: r.businessPartnerPortalBusinessPartner.id,
      to: r.businessPartnerPortalPartnerContact.businessPartnerId,
    }),
    extractionFields: r.many.businessPartnerPortalPartnerExtractionField({
      from: r.businessPartnerPortalBusinessPartner.id,
      to: r.businessPartnerPortalPartnerExtractionField.businessPartnerId,
    }),
    addresses: r.many.businessPartnerPortalPartnerAddress({
      from: r.businessPartnerPortalBusinessPartner.id,
      to: r.businessPartnerPortalPartnerAddress.businessPartnerId,
    }),
    partnerPaymentMethods: r.many.businessPartnerPortalPartnerPaymentMethod({
      from: r.businessPartnerPortalBusinessPartner.id,
      to: r.businessPartnerPortalPartnerPaymentMethod.businessPartnerId,
    }),
    legalEntities: r.many.businessPartnerPortalLegalEntity({
      from: r.businessPartnerPortalBusinessPartner.id.through(
        r.businessPartnerPortalBusinessPartnerLegalEntity.businessPartnerId,
      ),
      to: r.businessPartnerPortalLegalEntity.id.through(
        r.businessPartnerPortalBusinessPartnerLegalEntity.legalEntityId,
      ),
    }),
  },
  businessPartnerPortalPartnerContact: {
    businessPartner: r.one.businessPartnerPortalBusinessPartner({
      from: r.businessPartnerPortalPartnerContact.businessPartnerId,
      to: r.businessPartnerPortalBusinessPartner.id,
    }),
  },
  businessPartnerPortalSupplierDocument: {
    businessPartner: r.one.businessPartnerPortalBusinessPartner({
      from: r.businessPartnerPortalSupplierDocument.businessPartnerId,
      to: r.businessPartnerPortalBusinessPartner.id,
    }),
    legalEntity: r.one.businessPartnerPortalLegalEntity({
      from: r.businessPartnerPortalSupplierDocument.legalEntityId,
      to: r.businessPartnerPortalLegalEntity.id,
    }),
    purchaseInvoiceHeader: r.one.businessPartnerPortalPurchaseInvoiceHeader({
      from: r.businessPartnerPortalSupplierDocument.purchaseInvoiceHeaderId,
      to: r.businessPartnerPortalPurchaseInvoiceHeader.id,
    }),
  },
  businessPartnerPortalPurchaseInvoiceHeader: {
    businessPartner: r.one.businessPartnerPortalBusinessPartner({
      from: r.businessPartnerPortalPurchaseInvoiceHeader.businessPartnerId,
      to: r.businessPartnerPortalBusinessPartner.id,
    }),
    legalEntity: r.one.businessPartnerPortalLegalEntity({
      from: r.businessPartnerPortalPurchaseInvoiceHeader.legalEntityId,
      to: r.businessPartnerPortalLegalEntity.id,
    }),
    paymentMethod: r.one.businessPartnerPortalPaymentMethod({
      from: r.businessPartnerPortalPurchaseInvoiceHeader.paymentMethodId,
      to: r.businessPartnerPortalPaymentMethod.id,
    }),
    positions: r.many.businessPartnerPortalPurchaseInvoicePosition({
      from: r.businessPartnerPortalPurchaseInvoiceHeader.id,
      to: r.businessPartnerPortalPurchaseInvoicePosition.purchaseInvoiceHeaderId,
    }),
    taxBreakdowns: r.many.businessPartnerPortalPurchaseInvoiceTaxBreakdown({
      from: r.businessPartnerPortalPurchaseInvoiceHeader.id,
      to: r.businessPartnerPortalPurchaseInvoiceTaxBreakdown.purchaseInvoiceHeaderId,
    }),
    traces: r.many.businessPartnerPortalPurchaseInvoiceTrace({
      from: r.businessPartnerPortalPurchaseInvoiceHeader.id,
      to: r.businessPartnerPortalPurchaseInvoiceTrace.purchaseInvoiceHeaderId,
    }),
    supplierDocument: r.one.businessPartnerPortalSupplierDocument(),
    customFieldValues: r.many.businessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue({
      from: r.businessPartnerPortalPurchaseInvoiceHeader.id,
      to: r.businessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue.purchaseInvoiceHeaderId,
    }),
  },
  businessPartnerPortalPurchaseInvoicePosition: {
    purchaseInvoiceHeader: r.one.businessPartnerPortalPurchaseInvoiceHeader({
      from: r.businessPartnerPortalPurchaseInvoicePosition.purchaseInvoiceHeaderId,
      to: r.businessPartnerPortalPurchaseInvoiceHeader.id,
    }),
    taxes: r.many.businessPartnerPortalPurchaseInvoicePositionTax({
      from: r.businessPartnerPortalPurchaseInvoicePosition.id,
      to: r.businessPartnerPortalPurchaseInvoicePositionTax.purchaseInvoicePositionId,
    }),
    customFieldValues: r.many.businessPartnerPortalPurchaseInvoicePositionCustomFieldValue({
      from: r.businessPartnerPortalPurchaseInvoicePosition.id,
      to: r.businessPartnerPortalPurchaseInvoicePositionCustomFieldValue.purchaseInvoicePositionId,
    }),
  },
  businessPartnerPortalLegalEntity: {
    businessPartners: r.many.businessPartnerPortalBusinessPartner({
      from: r.businessPartnerPortalLegalEntity.id.through(
        r.businessPartnerPortalBusinessPartnerLegalEntity.legalEntityId,
      ),
      to: r.businessPartnerPortalBusinessPartner.id.through(
        r.businessPartnerPortalBusinessPartnerLegalEntity.businessPartnerId,
      ),
    }),
    contacts: r.many.businessPartnerPortalLegalEntityContact({
      from: r.businessPartnerPortalLegalEntity.id,
      to: r.businessPartnerPortalLegalEntityContact.legalEntityId,
    }),
    extractionFields: r.many.businessPartnerPortalLegalEntityExtractionField({
      from: r.businessPartnerPortalLegalEntity.id,
      to: r.businessPartnerPortalLegalEntityExtractionField.legalEntityId,
    }),
    customFieldValues: r.many.businessPartnerPortalLegalEntityCustomFieldValue({
      from: r.businessPartnerPortalLegalEntity.id,
      to: r.businessPartnerPortalLegalEntityCustomFieldValue.legalEntityId,
    }),
  },
  businessPartnerPortalLegalEntityContact: {
    legalEntity: r.one.businessPartnerPortalLegalEntity({
      from: r.businessPartnerPortalLegalEntityContact.legalEntityId,
      to: r.businessPartnerPortalLegalEntity.id,
    }),
  },
  businessPartnerPortalBusinessPartnerLegalEntity: {
    businessPartner: r.one.businessPartnerPortalBusinessPartner({
      from: r.businessPartnerPortalBusinessPartnerLegalEntity.businessPartnerId,
      to: r.businessPartnerPortalBusinessPartner.id,
    }),
    legalEntity: r.one.businessPartnerPortalLegalEntity({
      from: r.businessPartnerPortalBusinessPartnerLegalEntity.legalEntityId,
      to: r.businessPartnerPortalLegalEntity.id,
    }),
  },
  businessPartnerPortalPaymentMethod: {},
  businessPartnerPortalPartnerPaymentMethod: {
    businessPartner: r.one.businessPartnerPortalBusinessPartner({
      from: r.businessPartnerPortalPartnerPaymentMethod.businessPartnerId,
      to: r.businessPartnerPortalBusinessPartner.id,
    }),
    paymentMethod: r.one.businessPartnerPortalPaymentMethod({
      from: r.businessPartnerPortalPartnerPaymentMethod.paymentMethodId,
      to: r.businessPartnerPortalPaymentMethod.id,
    }),
  },
  businessPartnerPortalPurchaseInvoicePositionTax: {
    purchaseInvoicePosition: r.one.businessPartnerPortalPurchaseInvoicePosition({
      from: r.businessPartnerPortalPurchaseInvoicePositionTax.purchaseInvoicePositionId,
      to: r.businessPartnerPortalPurchaseInvoicePosition.id,
    }),
  },
  businessPartnerPortalPurchaseInvoiceTaxBreakdown: {
    purchaseInvoiceHeader: r.one.businessPartnerPortalPurchaseInvoiceHeader({
      from: r.businessPartnerPortalPurchaseInvoiceTaxBreakdown.purchaseInvoiceHeaderId,
      to: r.businessPartnerPortalPurchaseInvoiceHeader.id,
    }),
  },
  businessPartnerPortalPurchaseInvoiceTrace: {
    purchaseInvoiceHeader: r.one.businessPartnerPortalPurchaseInvoiceHeader({
      from: r.businessPartnerPortalPurchaseInvoiceTrace.purchaseInvoiceHeaderId,
      to: r.businessPartnerPortalPurchaseInvoiceHeader.id,
    }),
  },
  businessPartnerPortalPartnerAddress: {
    businessPartner: r.one.businessPartnerPortalBusinessPartner({
      from: r.businessPartnerPortalPartnerAddress.businessPartnerId,
      to: r.businessPartnerPortalBusinessPartner.id,
    }),
  },
  businessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue: {
    purchaseInvoiceHeader: r.one.businessPartnerPortalPurchaseInvoiceHeader(),
  },
  businessPartnerPortalPurchaseInvoicePositionCustomFieldValue: {
    purchaseInvoicePosition: r.one.businessPartnerPortalPurchaseInvoicePosition(),
  },
  businessPartnerPortalExtractionField: {},
  businessPartnerPortalExtractionTemplateField: {
    extractionField: r.one.businessPartnerPortalExtractionField({
      from: r.businessPartnerPortalExtractionTemplateField.extractionFieldId,
      to: r.businessPartnerPortalExtractionField.id,
    }),
  },
  businessPartnerPortalLegalEntityExtractionField: {
    legalEntity: r.one.businessPartnerPortalLegalEntity({
      from: r.businessPartnerPortalLegalEntityExtractionField.legalEntityId,
      to: r.businessPartnerPortalLegalEntity.id,
    }),
    extractionField: r.one.businessPartnerPortalExtractionField({
      from: r.businessPartnerPortalLegalEntityExtractionField.extractionFieldId,
      to: r.businessPartnerPortalExtractionField.id,
    }),
  },
  businessPartnerPortalPartnerExtractionField: {
    businessPartner: r.one.businessPartnerPortalBusinessPartner({
      from: r.businessPartnerPortalPartnerExtractionField.businessPartnerId,
      to: r.businessPartnerPortalBusinessPartner.id,
    }),
    extractionField: r.one.businessPartnerPortalExtractionField({
      from: r.businessPartnerPortalPartnerExtractionField.extractionFieldId,
      to: r.businessPartnerPortalExtractionField.id,
    }),
  },
  businessPartnerPortalLegalEntityCustomFieldValue: {
    legalEntity: r.one.businessPartnerPortalLegalEntity(),
  },
}));
