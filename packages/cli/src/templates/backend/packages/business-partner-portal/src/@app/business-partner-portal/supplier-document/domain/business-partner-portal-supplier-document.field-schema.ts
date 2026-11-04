/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalSupplierDocument, derived from cliter/business-partner-portal/supplier-document.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalSupplierDocumentFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'tenantId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'tenant',
    type: 'relation',
    cardinality: 'one',
    target: () => IamTenantFieldSchema,
  },
  {
    name: 'businessPartnerId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'businessPartner',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalBusinessPartnerFieldSchema,
  },
  {
    name: 'legalEntityId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'legalEntity',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalLegalEntityFieldSchema,
  },
  {
    name: 'receptionChannel',
    type: 'enum',
    nullable: false,
    enumOptions: ['EMAIL', 'MANUAL', 'PORTAL'],
  },
  {
    name: 'documentNumber',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'documentType',
    type: 'enum',
    nullable: true,
    enumOptions: ['INVOICE', 'CREDIT_NOTE', 'DEBIT_NOTE', 'PROFORMA', 'OTHER'],
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: [
      'PENDING_UPLOAD',
      'UPLOADED',
      'VALIDATED',
      'SENT_FOR_PROCESSING',
      'PROCESSING',
      'PROCESSED',
      'LINKED',
      'ERROR',
      'REJECTED',
      'DISCARDED',
    ],
  },
  {
    name: 'classification',
    type: 'enum',
    nullable: true,
    enumOptions: ['INVOICE', 'DOUBTFUL', 'NOT_INVOICE'],
  },
  {
    name: 'file',
    type: 'jsonb',
    nullable: true,
    createOnly: true,
  },
  {
    name: 'fileHash',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'supplierInvoiceNumber',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'supplierInvoiceDate',
    type: 'date',
    nullable: true,
  },
  {
    name: 'supplierInvoiceAmount',
    type: 'decimal',
    nullable: true,
    decimals: [12, 2],
  },
  {
    name: 'currencyCode',
    type: 'char',
    nullable: true,
    maxLength: 3,
  },
  {
    name: 'externalDocumentId',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'externalCompanyCode',
    type: 'varchar',
    nullable: true,
    maxLength: 16,
  },
  {
    name: 'externalProcessingStatus',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'purchaseInvoiceHeaderId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'purchaseInvoiceHeader',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema,
  },
  {
    name: 'ocrConfidenceScore',
    type: 'decimal',
    nullable: true,
    decimals: [5, 2],
  },
  {
    name: 'ocrData',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'sentForProcessingAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'processedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'linkedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'errorCode',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'errorMessage',
    type: 'text',
    nullable: true,
  },
  {
    name: 'retryCount',
    type: 'smallint',
    nullable: false,
  },
  {
    name: 'lastRetryAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'notes',
    type: 'text',
    nullable: true,
  },
  {
    name: 'supplierNotes',
    type: 'text',
    nullable: true,
  },
  {
    name: 'rejectionNotes',
    type: 'text',
    nullable: true,
  },
  {
    name: 'isArchived',
    type: 'boolean',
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
