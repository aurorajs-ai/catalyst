/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line/domain';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerInvoice, derived from cliter/biller/invoice.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerInvoiceFieldSchema: FieldSchema[] = [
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
    name: 'customerId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'customer',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerCustomerFieldSchema,
  },
  {
    name: 'period',
    type: 'char',
    nullable: false,
    maxLength: 6,
    rules: { minLength: 1 },
  },
  {
    name: 'periodStart',
    type: 'date',
    nullable: false,
  },
  {
    name: 'periodEnd',
    type: 'date',
    nullable: false,
  },
  {
    name: 'issuedAt',
    type: 'date',
    nullable: false,
  },
  {
    name: 'dueDate',
    type: 'date',
    nullable: false,
  },
  {
    name: 'number',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
    readonly: true,
  },
  {
    name: 'idempotencyKey',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
    readonly: true,
  },
  {
    name: 'netTotal',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
    readonly: true,
  },
  {
    name: 'taxTotal',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
    readonly: true,
  },
  {
    name: 'grossTotal',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
    readonly: true,
  },
  {
    name: 'toRefund',
    type: 'boolean',
    nullable: false,
    readonly: true,
  },
  {
    name: 'remittanceId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'remittance',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerRemittanceFieldSchema,
  },
  {
    name: 'lines',
    type: 'relation',
    cardinality: 'many',
    target: () => BillerInvoiceLineFieldSchema,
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
