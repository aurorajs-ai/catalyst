/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerDeviceFieldSchema } from '@app/biller/device';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerPromotion, derived from cliter/biller/promotion.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerPromotionFieldSchema: FieldSchema[] = [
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
    name: 'description',
    type: 'varchar',
    nullable: true,
    maxLength: 510,
  },
  {
    name: 'scope',
    type: 'enum',
    nullable: false,
    enumOptions: ['DEVICE', 'SERVICE'],
  },
  {
    name: 'ruleType',
    type: 'enum',
    nullable: false,
    enumOptions: ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE', 'FORCE_PAY_PER_USE'],
  },
  {
    name: 'ruleValue',
    type: 'decimal',
    nullable: true,
    decimals: [12, 2],
  },
  {
    name: 'startsAt',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'endsAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'isActive',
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
