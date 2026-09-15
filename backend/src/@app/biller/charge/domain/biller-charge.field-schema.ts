/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerCharge, derived from cliter/biller/charge.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerChargeFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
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
    name: 'deviceId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'device',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerDeviceFieldSchema,
  },
  {
    name: 'concept',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'amount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'chargedAt',
    type: 'date',
    nullable: false,
  },
  {
    name: 'billedAt',
    type: 'dateTime',
    nullable: true,
    readOnly: true,
  },
  {
    name: 'billedByBillingRunId',
    type: 'id',
    nullable: true,
    maxLength: 36,
    readOnly: true,
  },
  {
    name: 'billedByBillingRun',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerBillingRunFieldSchema,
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
