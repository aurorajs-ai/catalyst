/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoiceHeaderFieldSchema } from '@app/business-partner-portal/sales-invoice-header/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalSalesInvoicePosition, derived from cliter/business-partner-portal/sales-invoice-position.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalSalesInvoicePositionFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'salesInvoiceHeaderId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'salesInvoiceHeader',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalSalesInvoiceHeaderFieldSchema,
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
    name: 'taxPercent',
    type: 'decimal',
    nullable: false,
    decimals: [5, 2],
  },
  {
    name: 'taxAmount',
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
    name: 'notes',
    type: 'text',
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
