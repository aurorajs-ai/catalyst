/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalPurchaseInvoiceTrace, derived from cliter/business-partner-portal/purchase-invoice-trace.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema: FieldSchema[] = [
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
    name: 'eventType',
    type: 'enum',
    nullable: false,
    enumOptions: [
      'RULE_ACTION',
      'EXTRACTION_HANDLER_ERROR',
      'SUPPLIER_DATA_COPIED',
      'LEGAL_ENTITY_DATA_COPIED',
      'SUPPLIER_TIN_MISMATCH',
      'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
      'SUPPLIER_NAME_TIEBREAK',
      'TAX_UNMATCHED',
      'TAX_AMBIGUOUS',
      'TAX_AMOUNT_MISMATCH',
      'TOTAL_AMOUNT_MISMATCH',
      'LINE_AMOUNTS_TAX_INCLUSIVE_CONVERTED',
      'TAX_RATE_DEDUCED',
      'PDF_FORWARD_FAILED',
      'EXTRACTION_STEP_TWO_REQUESTED',
      'EXTRACTION_STEP_TWO_FIELDS_READ',
      'EXTRACTION_STEP_TWO_RECONCILED',
      'REQUIRED_EXTRACTION_FIELDS_MISSING',
      'SENT_TO_ERP',
      'SEND_FAILED',
      'ARCHIVED',
      'ARCHIVE_FAILED',
    ],
  },
  {
    name: 'accountId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'account',
    type: 'relation',
    cardinality: 'one',
    target: () => IamAccountFieldSchema,
  },
  {
    name: 'detail',
    type: 'jsonb',
    nullable: false,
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
