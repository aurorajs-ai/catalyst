/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerBillingRunStage, derived from cliter/biller/billing-run-stage.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerBillingRunStageFieldSchema: FieldSchema[] = [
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
    name: 'jobsTotal',
    type: 'int',
    nullable: false,
    readonly: true,
  },
  {
    name: 'jobsCompleted',
    type: 'int',
    nullable: false,
    readonly: true,
  },
  {
    name: 'jobsFailed',
    type: 'int',
    nullable: false,
    readonly: true,
  },
  {
    name: 'jobsPending',
    type: 'int',
    nullable: false,
    readonly: true,
  },
  {
    name: 'startedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'finishedAt',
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
