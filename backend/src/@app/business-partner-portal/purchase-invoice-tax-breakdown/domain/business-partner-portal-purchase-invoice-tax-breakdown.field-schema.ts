/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
import { FiscalTaxFieldSchema } from '@app/fiscal/tax/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalPurchaseInvoiceTaxBreakdown, derived from blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'purchaseInvoiceHeaderId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'purchaseInvoiceHeader',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema,
  },
  {
    name: 'taxId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'tax',
    type: 'relation',
    cardinality: 'one',
    target: () => FiscalTaxFieldSchema,
  },
  {
    name: 'label',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'percentage',
    type: 'decimal',
    nullable: true,
    decimals: [5, 2],
  },
  {
    name: 'base',
    type: 'decimal',
    nullable: true,
    decimals: [12, 2],
  },
  {
    name: 'amount',
    type: 'decimal',
    nullable: true,
    decimals: [12, 2],
  },
  {
    name: 'createdAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'updatedAt',
    type: 'dateTime',
    nullable: true,
  },
];
