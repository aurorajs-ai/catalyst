/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerRemittance, derived from cliter/biller/remittance.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerRemittanceFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'billingRunId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'billingRun',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerBillingRunFieldSchema,
  },
  {
    name: 'period',
    type: 'char',
    nullable: false,
    maxLength: 6,
    rules: { minLength: 1 },
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['GENERATED', 'SENT'],
  },
  {
    name: 'isPartial',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'invoiceCount',
    type: 'int',
    nullable: false,
  },
  {
    name: 'totalAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'generatedAt',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'invoices',
    type: 'relation',
    cardinality: 'many',
    target: () => BillerInvoiceFieldSchema,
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
