/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { BusinessPartnerPortalPaymentMethodFieldSchema } from '@app/business-partner-portal/payment-method/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalPartnerPaymentMethod, derived from blueprint/business-partner-portal/partner-payment-method.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalPartnerPaymentMethodFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'businessPartnerId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'businessPartner',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalBusinessPartnerFieldSchema,
  },
  {
    name: 'paymentMethodId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'paymentMethod',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalPaymentMethodFieldSchema,
  },
  {
    name: 'label',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'accountNumber',
    type: 'encrypted',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'accountHolderName',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'bankName',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'routingNumber',
    type: 'encrypted',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'iban',
    type: 'encrypted',
    nullable: true,
    maxLength: 34,
  },
  {
    name: 'swiftCode',
    type: 'encrypted',
    nullable: true,
    maxLength: 11,
  },
  {
    name: 'currencyCode',
    type: 'char',
    nullable: true,
    maxLength: 3,
  },
  {
    name: 'expirationDate',
    type: 'date',
    nullable: true,
  },
  {
    name: 'isPrimary',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'notes',
    type: 'text',
    nullable: true,
  },
  {
    name: 'lastUsedAt',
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
