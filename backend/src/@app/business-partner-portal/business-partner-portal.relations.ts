/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal
 */
import { businessPartnerPortalBusinessPartnerLegalEntityTable } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { businessPartnerPortalBusinessPartnerTable } from '@app/business-partner-portal/business-partner/index.js';
import { businessPartnerPortalFiscalPositionTable } from '@app/business-partner-portal/fiscal-position/index.js';
import { businessPartnerPortalLegalEntityContactTable } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { businessPartnerPortalLegalEntityTable } from '@app/business-partner-portal/legal-entity/index.js';
import { businessPartnerPortalPartnerContactTable } from '@app/business-partner-portal/partner-contact/index.js';
import { businessPartnerPortalPaymentCollectionModeTable } from '@app/business-partner-portal/payment-collection-mode/index.js';
import { businessPartnerPortalPaymentModeTable } from '@app/business-partner-portal/payment-mode/index.js';
import { businessPartnerPortalPurchaseInvoiceHeaderTable } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { businessPartnerPortalPurchaseInvoicePositionTable } from '@app/business-partner-portal/purchase-invoice-position/index.js';
import { businessPartnerPortalSalesInvoiceHeaderTable } from '@app/business-partner-portal/sales-invoice-header/index.js';
import { businessPartnerPortalSalesInvoicePositionTable } from '@app/business-partner-portal/sales-invoice-position/index.js';
import { businessPartnerPortalSupplierDocumentTable } from '@app/business-partner-portal/supplier-document/index.js';
import { businessPartnerPortalTaxFiscalPositionTable } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { businessPartnerPortalTaxGroupTable } from '@app/business-partner-portal/tax-group/index.js';
import { businessPartnerPortalTaxTable } from '@app/business-partner-portal/tax/index.js';
import { defineRelations } from 'drizzle-orm';

export const businessPartnerPortalSchema = {
  businessPartnerPortalPaymentMode: businessPartnerPortalPaymentModeTable,
  businessPartnerPortalBusinessPartner: businessPartnerPortalBusinessPartnerTable,
  businessPartnerPortalPartnerContact: businessPartnerPortalPartnerContactTable,
  businessPartnerPortalPaymentCollectionMode: businessPartnerPortalPaymentCollectionModeTable,
  businessPartnerPortalSupplierDocument: businessPartnerPortalSupplierDocumentTable,
  businessPartnerPortalPurchaseInvoiceHeader: businessPartnerPortalPurchaseInvoiceHeaderTable,
  businessPartnerPortalPurchaseInvoicePosition: businessPartnerPortalPurchaseInvoicePositionTable,
  businessPartnerPortalSalesInvoiceHeader: businessPartnerPortalSalesInvoiceHeaderTable,
  businessPartnerPortalSalesInvoicePosition: businessPartnerPortalSalesInvoicePositionTable,
  businessPartnerPortalLegalEntity: businessPartnerPortalLegalEntityTable,
  businessPartnerPortalBusinessPartnerLegalEntity:
    businessPartnerPortalBusinessPartnerLegalEntityTable,
  businessPartnerPortalLegalEntityContact: businessPartnerPortalLegalEntityContactTable,
  businessPartnerPortalTax: businessPartnerPortalTaxTable,
  businessPartnerPortalFiscalPosition: businessPartnerPortalFiscalPositionTable,
  businessPartnerPortalTaxFiscalPosition: businessPartnerPortalTaxFiscalPositionTable,
  businessPartnerPortalTaxGroup: businessPartnerPortalTaxGroupTable,
};

export const businessPartnerPortalRelations = defineRelations(businessPartnerPortalSchema, (r) => ({
  businessPartnerPortalPaymentMode: {},
  businessPartnerPortalBusinessPartner: {
    contacts: r.many.businessPartnerPortalPartnerContact({
      from: r.businessPartnerPortalBusinessPartner.id,
      to: r.businessPartnerPortalPartnerContact.businessPartnerId,
    }),
    paymentCollectionModes: r.many.businessPartnerPortalPaymentCollectionMode({
      from: r.businessPartnerPortalBusinessPartner.id,
      to: r.businessPartnerPortalPaymentCollectionMode.businessPartnerId,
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
  businessPartnerPortalPaymentCollectionMode: {
    businessPartner: r.one.businessPartnerPortalBusinessPartner({
      from: r.businessPartnerPortalPaymentCollectionMode.businessPartnerId,
      to: r.businessPartnerPortalBusinessPartner.id,
    }),
    paymentMode: r.one.businessPartnerPortalPaymentMode({
      from: r.businessPartnerPortalPaymentCollectionMode.paymentModeId,
      to: r.businessPartnerPortalPaymentMode.id,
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
    positions: r.many.businessPartnerPortalPurchaseInvoicePosition({
      from: r.businessPartnerPortalPurchaseInvoiceHeader.id,
      to: r.businessPartnerPortalPurchaseInvoicePosition.purchaseInvoiceHeaderId,
    }),
    supplierDocument: r.one.businessPartnerPortalSupplierDocument(),
  },
  businessPartnerPortalPurchaseInvoicePosition: {
    purchaseInvoiceHeader: r.one.businessPartnerPortalPurchaseInvoiceHeader({
      from: r.businessPartnerPortalPurchaseInvoicePosition.purchaseInvoiceHeaderId,
      to: r.businessPartnerPortalPurchaseInvoiceHeader.id,
    }),
  },
  businessPartnerPortalSalesInvoiceHeader: {
    businessPartner: r.one.businessPartnerPortalBusinessPartner({
      from: r.businessPartnerPortalSalesInvoiceHeader.businessPartnerId,
      to: r.businessPartnerPortalBusinessPartner.id,
    }),
    positions: r.many.businessPartnerPortalSalesInvoicePosition({
      from: r.businessPartnerPortalSalesInvoiceHeader.id,
      to: r.businessPartnerPortalSalesInvoicePosition.salesInvoiceHeaderId,
    }),
  },
  businessPartnerPortalSalesInvoicePosition: {
    salesInvoiceHeader: r.one.businessPartnerPortalSalesInvoiceHeader({
      from: r.businessPartnerPortalSalesInvoicePosition.salesInvoiceHeaderId,
      to: r.businessPartnerPortalSalesInvoiceHeader.id,
    }),
  },
  businessPartnerPortalLegalEntity: {
    contacts: r.many.businessPartnerPortalLegalEntityContact({
      from: r.businessPartnerPortalLegalEntity.id,
      to: r.businessPartnerPortalLegalEntityContact.legalEntityId,
    }),
    businessPartners: r.many.businessPartnerPortalBusinessPartner({
      from: r.businessPartnerPortalLegalEntity.id.through(
        r.businessPartnerPortalBusinessPartnerLegalEntity.legalEntityId,
      ),
      to: r.businessPartnerPortalBusinessPartner.id.through(
        r.businessPartnerPortalBusinessPartnerLegalEntity.businessPartnerId,
      ),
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
  businessPartnerPortalTax: {
    taxGroup: r.one.businessPartnerPortalTaxGroup({
      from: r.businessPartnerPortalTax.taxGroupId,
      to: r.businessPartnerPortalTaxGroup.id,
    }),
    fiscalPositions: r.many.businessPartnerPortalFiscalPosition({
      from: r.businessPartnerPortalTax.id.through(r.businessPartnerPortalTaxFiscalPosition.taxId),
      to: r.businessPartnerPortalFiscalPosition.id.through(
        r.businessPartnerPortalTaxFiscalPosition.fiscalPositionId,
      ),
    }),
  },
  businessPartnerPortalFiscalPosition: {},
  businessPartnerPortalTaxFiscalPosition: {
    tax: r.one.businessPartnerPortalTax({
      from: r.businessPartnerPortalTaxFiscalPosition.taxId,
      to: r.businessPartnerPortalTax.id,
    }),
    fiscalPosition: r.one.businessPartnerPortalFiscalPosition({
      from: r.businessPartnerPortalTaxFiscalPosition.fiscalPositionId,
      to: r.businessPartnerPortalFiscalPosition.id,
    }),
  },
  businessPartnerPortalTaxGroup: {},
}));
