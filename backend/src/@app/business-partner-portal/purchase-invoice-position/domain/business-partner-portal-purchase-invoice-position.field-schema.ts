/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
import { BusinessPartnerPortalPurchaseInvoicePositionTaxFieldSchema } from '@app/business-partner-portal/purchase-invoice-position-tax/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalPurchaseInvoicePosition, derived from blueprint/business-partner-portal/purchase-invoice-position.module.yaml.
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
    decimals: [12, 4],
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
    decimals: [12, 4],
  },
  {
    name: 'subtotal',
    type: 'decimal',
    nullable: false,
    decimals: [12, 4],
  },
  {
    name: 'positionTotal',
    type: 'decimal',
    nullable: false,
    decimals: [12, 4],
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
  {
    name: 'customFieldValues',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueFieldSchema,
  },
];

/**
 * FieldSchema for the BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValue satellite table
 * (hasCustomFields: true — design.md D2, point 5). Referenced by the
 * `customFieldValues` relation entry above so @Format/@ApplySchema recurse
 * into value rows.
 */
export const BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueFieldSchema: FieldSchema[] =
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
      name: 'purchaseInvoicePositionId',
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
