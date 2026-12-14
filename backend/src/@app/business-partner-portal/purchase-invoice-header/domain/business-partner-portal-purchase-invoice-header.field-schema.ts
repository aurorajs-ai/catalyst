/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { AutomationRulesEngineDecisionFieldSchema } from '@app/automation/rules-engine-decision/domain/index.js';
import { AutomationStateMachineHistoryFieldSchema } from '@app/automation/state-machine-history/domain/index.js';
import { AutomationStateMachineStateFieldSchema } from '@app/automation/state-machine-state/domain/index.js';
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { BusinessPartnerPortalPaymentMethodFieldSchema } from '@app/business-partner-portal/payment-method/domain/index.js';
import { BusinessPartnerPortalPurchaseInvoicePositionFieldSchema } from '@app/business-partner-portal/purchase-invoice-position/domain/index.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/domain/index.js';
import { BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema } from '@app/business-partner-portal/purchase-invoice-trace/domain/index.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalPurchaseInvoiceHeader, derived from blueprint/business-partner-portal/purchase-invoice-header.module.yaml.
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
    readOnly: true,
  },
  {
    name: 'supplierInvoiceNumber',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'originalSupplierInvoiceNumber',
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
    name: 'fiscalPositionId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'fiscalPosition',
    type: 'relation',
    cardinality: 'one',
    target: () => FiscalPositionFieldSchema,
  },
  {
    name: 'supplierLegalName',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'supplierTin',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'supplierAddressLine1',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'supplierAddressLine2',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'supplierCity',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'supplierPostalCode',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'supplierProvince',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'supplierCountryCode',
    type: 'char',
    nullable: true,
    maxLength: 2,
  },
  {
    name: 'legalEntityLegalName',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'legalEntityTin',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'invoiceDate',
    type: 'date',
    nullable: true,
  },
  {
    name: 'registrationDate',
    type: 'date',
    nullable: true,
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
    name: 'stateId',
    type: 'id',
    nullable: false,
    maxLength: 36,
    readOnly: true,
  },
  {
    name: 'state',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationStateMachineStateFieldSchema,
  },
  {
    name: 'erpStatusId',
    type: 'id',
    nullable: true,
    maxLength: 36,
    readOnly: true,
  },
  {
    name: 'erpStatus',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationStateMachineStateFieldSchema,
  },
  {
    name: 'isDuplicateForced',
    type: 'boolean',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'isDoubtResolved',
    type: 'boolean',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'issues',
    type: 'array',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'stepTwoDiscrepancies',
    type: 'jsonb',
    nullable: false,
    readOnly: true,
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
    name: 'hasManualTaxAmounts',
    type: 'boolean',
    nullable: false,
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
    nullable: true,
    maxLength: 3,
  },
  {
    name: 'paymentMethodLabel',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'paymentMethodId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'paymentMethod',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalPaymentMethodFieldSchema,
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
    name: 'taxBreakdowns',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema,
  },
  {
    name: 'traces',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalPurchaseInvoiceTraceFieldSchema,
  },
  {
    name: 'stateHistories',
    type: 'relation',
    cardinality: 'many',
    target: () => AutomationStateMachineHistoryFieldSchema,
  },
  {
    name: 'decisions',
    type: 'relation',
    cardinality: 'many',
    target: () => AutomationRulesEngineDecisionFieldSchema,
  },
  {
    name: 'supplierDocument',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalSupplierDocumentFieldSchema,
  },
  {
    name: 'extractedData',
    type: 'jsonb',
    nullable: true,
    readOnly: true,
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
  {
    name: 'customFieldValues',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueFieldSchema,
  },
];

/**
 * FieldSchema for the BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValue satellite table
 * (hasCustomFields: true — design.md D2, point 5). Referenced by the
 * `customFieldValues` relation entry above so @Format/@ApplySchema recurse
 * into value rows.
 */
export const BusinessPartnerPortalPurchaseInvoiceHeaderCustomFieldValueFieldSchema: FieldSchema[] =
  [
    {
      name: 'id',
      type: 'id',
      nullable: false,
    },
    {
      name: 'rowId',
      type: 'bigint',
      nullable: false,
    },
    {
      name: 'purchaseInvoiceHeaderId',
      type: 'id',
      nullable: false,
    },
    {
      name: 'definitionId',
      type: 'id',
      nullable: false,
    },
    {
      name: 'valueText',
      type: 'text',
      nullable: true,
    },
    {
      name: 'valueNumber',
      type: 'decimal',
      nullable: true,
    },
    {
      name: 'valueDate',
      type: 'date',
      nullable: true,
    },
    {
      name: 'valueBoolean',
      type: 'boolean',
      nullable: true,
    },
    {
      name: 'valueOptionId',
      type: 'id',
      nullable: true,
    },
    {
      name: 'valueOptionIds',
      type: 'array',
      nullable: true,
    },
    {
      name: 'valueEncrypted',
      type: 'encrypted',
      nullable: true,
    },
    {
      name: 'createdAt',
      type: 'timestamp',
      nullable: true,
    },
    {
      name: 'updatedAt',
      type: 'timestamp',
      nullable: true,
    },
  ];
