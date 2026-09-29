/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position.aurora.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
import { BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema } from '@app/business-partner-portal/purchase-invoice-position-tax/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalPurchaseInvoicePosition, derived from cliter/business-partner-portal/purchase-invoice-position.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalPurchaseInvoicePositionFieldSchema: FieldSchema[] = [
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
    name: 'positionNumber',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'description',
    type: 'varchar',
    nullable: false,
    maxLength: 510,
    rules: { minLength: 1 },
  },
  {
    name: 'productCode',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'quantity',
    type: 'decimal',
    nullable: false,
    decimals: [10, 4],
  },
  {
    name: 'unitPrice',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'discountPercent',
    type: 'decimal',
    nullable: false,
    decimals: [5, 2],
  },
  {
    name: 'discountAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'subtotal',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'positionTotal',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'expenseCategory',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'notes',
    type: 'text',
    nullable: true,
  },
  {
    name: 'taxes',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema,
  },
  {
    name: 'meta',
    type: 'jsonb',
    nullable: true,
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
  {
    name: 'deletedAt',
    type: 'dateTime',
    nullable: true,
  },
];
