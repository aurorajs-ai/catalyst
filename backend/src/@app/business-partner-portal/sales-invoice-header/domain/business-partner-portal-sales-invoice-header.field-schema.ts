/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { BusinessPartnerPortalSalesInvoicePositionFieldSchema } from '@app/business-partner-portal/sales-invoice-position/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalSalesInvoiceHeader, derived from cliter/business-partner-portal/sales-invoice-header.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalSalesInvoiceHeaderFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'invoiceNumber',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'externalId',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'externalSystemCode',
    type: 'varchar',
    nullable: true,
    maxLength: 16,
  },
  {
    name: 'businessPartnerId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'businessPartner',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalBusinessPartnerFieldSchema,
  },
  {
    name: 'invoiceDate',
    type: 'date',
    nullable: false,
  },
  {
    name: 'dueDate',
    type: 'date',
    nullable: true,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['DRAFT', 'SENT', 'PAID', 'PARTIALLY_PAID', 'OVERDUE', 'CANCELLED', 'REFUNDED'],
  },
  {
    name: 'subtotal',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'taxAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'discountAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'totalAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'paidAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'currencyCode',
    type: 'char',
    nullable: false,
    maxLength: 3,
    rules: { minLength: 1 },
  },
  {
    name: 'paymentTermDays',
    type: 'smallint',
    nullable: true,
  },
  {
    name: 'notes',
    type: 'text',
    nullable: true,
  },
  {
    name: 'customerNotes',
    type: 'text',
    nullable: true,
  },
  {
    name: 'positions',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalSalesInvoicePositionFieldSchema,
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
