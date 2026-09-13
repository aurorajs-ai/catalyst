/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerService, derived from cliter/biller/service.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerServiceFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'requestId',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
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
    name: 'deviceCode',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'serviceType',
    type: 'enum',
    nullable: false,
    enumOptions: ['ORA', 'EESS', 'REST'],
  },
  {
    name: 'occurredAt',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'amount',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'discountAmount',
    type: 'decimal',
    nullable: true,
    decimals: [12, 2],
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
