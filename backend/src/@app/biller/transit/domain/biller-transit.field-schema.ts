/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerTransit, derived from cliter/biller/transit.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerTransitFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'externalId',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'deviceId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'device',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerDeviceFieldSchema,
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
    name: 'eventType',
    type: 'enum',
    nullable: false,
    enumOptions: ['CHARGE', 'CREDIT'],
  },
  {
    name: 'businessLine',
    type: 'enum',
    nullable: false,
    enumOptions: ['HIGHWAY', 'OTHER'],
  },
  {
    name: 'occurredAt',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'description',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'baseAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'discountAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'taxRate',
    type: 'decimal',
    nullable: false,
    decimals: [5, 4],
  },
  {
    name: 'netAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'grossAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'entry',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'route',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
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
