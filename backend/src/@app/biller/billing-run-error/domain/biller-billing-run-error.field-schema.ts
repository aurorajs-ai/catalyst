/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerBillingRunError, derived from cliter/biller/billing-run-error.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerBillingRunErrorFieldSchema: FieldSchema[] = [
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
    name: 'stage',
    type: 'enum',
    nullable: false,
    enumOptions: ['SYNC', 'CYCLE', 'CUSTOMER', 'INVOICE', 'PDF', 'REMITTANCE'],
  },
  {
    name: 'customerId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'customer',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerCustomerFieldSchema,
  },
  {
    name: 'jobId',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'attempts',
    type: 'int',
    nullable: false,
  },
  {
    name: 'error',
    type: 'text',
    nullable: false,
    rules: { minLength: 1 },
  },
  {
    name: 'recordedAt',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'retriedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'isResolved',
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
