/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { BusinessPartnerPortalPurchaseInvoicePositionFieldSchema } from '@app/business-partner-portal/purchase-invoice-position/domain/index.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalPurchaseInvoiceHeader, derived from cliter/business-partner-portal/purchase-invoice-header.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema: FieldSchema[] = [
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
    name: 'supplierInvoiceNumber',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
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
    name: 'receivedDate',
    type: 'date',
    nullable: true,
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
    enumOptions: [
      'DRAFT',
      'RECEIVED',
      'APPROVED',
      'PAID',
      'PARTIALLY_PAID',
      'OVERDUE',
      'CANCELLED',
      'REFUNDED',
    ],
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
    name: 'approvalNotes',
    type: 'text',
    nullable: true,
  },
  {
    name: 'positions',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalPurchaseInvoicePositionFieldSchema,
  },
  {
    name: 'supplierDocument',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalSupplierDocumentFieldSchema,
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
