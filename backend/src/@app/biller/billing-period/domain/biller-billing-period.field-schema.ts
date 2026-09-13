/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerBillingPeriod, derived from cliter/biller/billing-period.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerBillingPeriodFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'period',
    type: 'char',
    nullable: false,
    maxLength: 6,
    rules: { minLength: 1 },
  },
  {
    name: 'currentBillingRunId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'currentBillingRun',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerBillingRunFieldSchema,
  },
  {
    name: 'billedAt',
    type: 'dateTime',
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
