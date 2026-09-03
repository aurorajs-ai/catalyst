/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerCustomerFieldSchema } from '@app/biller/customer';
import { BillerPromotionFieldSchema } from '@app/biller/promotion';
import { BillerTariffFieldSchema } from '@app/biller/tariff';
import { BillerTransitFieldSchema } from '@app/biller/transit';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerDevice, derived from cliter/biller/device.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerDeviceFieldSchema: FieldSchema[] = [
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
    name: 'code',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'tariffId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'tariff',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerTariffFieldSchema,
  },
  {
    name: 'feeMode',
    type: 'enum',
    nullable: false,
    enumOptions: ['ANNUAL', 'PAY_PER_USE'],
  },
  {
    name: 'serialNumber',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'licensePlate',
    type: 'varchar',
    nullable: true,
    maxLength: 16,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['ACTIVE', 'INACTIVE'],
  },
  {
    name: 'deliveredAt',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'deregisteredAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'payPerUseFrom',
    type: 'date',
    nullable: true,
  },
  {
    name: 'payPerUseTo',
    type: 'date',
    nullable: true,
  },
  {
    name: 'promotions',
    type: 'relation',
    cardinality: 'many',
    target: () => BillerPromotionFieldSchema,
  },
  {
    name: 'transits',
    type: 'relation',
    cardinality: 'many',
    target: () => BillerTransitFieldSchema,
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
