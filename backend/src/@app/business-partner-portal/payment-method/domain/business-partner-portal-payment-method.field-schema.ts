/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalPaymentMethod, derived from blueprint/business-partner-portal/payment-method.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalPaymentMethodFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'externalId',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'description',
    type: 'text',
    nullable: true,
  },
  {
    name: 'type',
    type: 'enum',
    nullable: false,
    enumOptions: [
      'ELECTRONIC',
      'CASH',
      'CHECK',
      'CARD',
      'WIRE',
      'DIRECT_DEBIT',
      'DIGITAL_WALLET',
      'OTHER',
    ],
  },
  {
    name: 'direction',
    type: 'enum',
    nullable: false,
    enumOptions: ['INCOMING', 'OUTGOING'],
  },
  {
    name: 'isAccountNumberRequired',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'isRoutingInfoRequired',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'isRecurringSupported',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'sort',
    type: 'smallint',
    nullable: true,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'meta',
    type: 'jsonb',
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
