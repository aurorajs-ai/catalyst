/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerTariff, derived from cliter/biller/tariff.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerTariffFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: false,
    maxLength: 16,
    rules: { minLength: 1 },
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'feeAmount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'feeMode',
    type: 'enum',
    nullable: false,
    enumOptions: ['ANNUAL', 'PAY_PER_USE'],
  },
  {
    name: 'validFrom',
    type: 'date',
    nullable: false,
  },
  {
    name: 'validTo',
    type: 'date',
    nullable: true,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'devices',
    type: 'relation',
    cardinality: 'many',
    target: () => BillerDeviceFieldSchema,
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
