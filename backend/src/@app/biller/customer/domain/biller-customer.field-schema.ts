/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerBillingCycleFieldSchema } from '@app/biller/billing-cycle/domain';
import { BillerChargeFieldSchema } from '@app/biller/charge/domain';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { BillerServiceFieldSchema } from '@app/biller/service/domain';
import { BillerTransitFieldSchema } from '@app/biller/transit/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BillerCustomer, derived from cliter/biller/customer.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BillerCustomerFieldSchema: FieldSchema[] = [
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
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'surname',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'taxId',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'address',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'postalCode',
    type: 'varchar',
    nullable: true,
    maxLength: 16,
  },
  {
    name: 'city',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'country',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'iban',
    type: 'varchar',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'billingCycleId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'billingCycle',
    type: 'relation',
    cardinality: 'one',
    target: () => BillerBillingCycleFieldSchema,
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['ACTIVE', 'INACTIVE'],
  },
  {
    name: 'registeredAt',
    type: 'date',
    nullable: true,
  },
  {
    name: 'deregisteredAt',
    type: 'date',
    nullable: true,
  },
  {
    name: 'email',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'isBillingFailureSimulated',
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
    name: 'transits',
    type: 'relation',
    cardinality: 'many',
    target: () => BillerTransitFieldSchema,
  },
  {
    name: 'services',
    type: 'relation',
    cardinality: 'many',
    target: () => BillerServiceFieldSchema,
  },
  {
    name: 'charges',
    type: 'relation',
    cardinality: 'many',
    target: () => BillerChargeFieldSchema,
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
