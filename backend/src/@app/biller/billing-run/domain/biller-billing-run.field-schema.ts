/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingCycleFieldSchema } from '@app/biller/billing-cycle/domain';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage/domain';
import { IamAccountFieldSchema } from '@app/iam/account/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerBillingRun, derived from cliter/biller/billing-run.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerBillingRunFieldSchema: FieldSchema[] = [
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
    readOnly: true,
  },
  {
    name: 'billingCycleId',
    type: 'id',
    nullable: false,
    maxLength: 36,
    readOnly: true,
  },
  {
    name: 'billingCycle',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerBillingCycleFieldSchema,
  },
  {
    name: 'reservedPeriod',
    type: 'char',
    nullable: true,
    maxLength: 6,
    readOnly: true,
  },
  {
    name: 'state',
    type: 'enum',
    nullable: false,
    enumOptions: [
      'CREATED',
      'VALIDATING',
      'IN_PROGRESS',
      'COMPLETED',
      'COMPLETED_WITH_ERRORS',
      'FAILED',
      'CANCELLED',
    ],
    readOnly: true,
  },
  {
    name: 'launchedByAccountId',
    type: 'id',
    nullable: false,
    maxLength: 36,
    readOnly: true,
  },
  {
    name: 'launchedByAccount',
    type: 'relation',
    cardinality: 'one',
    target: () => IamAccountFieldSchema,
  },
  {
    name: 'customersTotal',
    type: 'int',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'customersOk',
    type: 'int',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'customersFailed',
    type: 'int',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'invoicesCreated',
    type: 'int',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'parameters',
    type: 'jsonb',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'failureReason',
    type: 'text',
    nullable: true,
    readOnly: true,
  },
  {
    name: 'startedAt',
    type: 'dateTime',
    nullable: true,
    readOnly: true,
  },
  {
    name: 'finishedAt',
    type: 'dateTime',
    nullable: true,
    readOnly: true,
  },
  {
    name: 'cancelledAt',
    type: 'dateTime',
    nullable: true,
    readOnly: true,
  },
  {
    name: 'stages',
    type: 'relation',
    cardinality: 'many',
    target: () => BillerBillingRunStageFieldSchema,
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
