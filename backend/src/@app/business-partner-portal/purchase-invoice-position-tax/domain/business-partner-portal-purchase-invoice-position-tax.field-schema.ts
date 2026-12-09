/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionFieldSchema } from '@app/business-partner-portal/purchase-invoice-position/domain/index.js';
import { FiscalTaxFieldSchema } from '@app/fiscal/tax/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalPurchaseInvoicePositionTax, derived from blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'purchaseInvoicePositionId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'purchaseInvoicePosition',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalPurchaseInvoicePositionFieldSchema,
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
    name: 'amount',
    type: 'decimal',
    nullable: true,
    decimals: [12, 4],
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
