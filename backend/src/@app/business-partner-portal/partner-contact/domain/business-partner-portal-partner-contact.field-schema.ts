/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalPartnerContact, derived from blueprint/business-partner-portal/partner-contact.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalPartnerContactFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'rowId',
    type: 'bigint',
    nullable: false,
    readOnly: true,
  },
  {
    name: 'tenantId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'tenant',
    type: 'relation',
    cardinality: 'one',
    target: () => IamTenantFieldSchema,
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
    name: 'firstName',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'lastName',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'position',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'department',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'email',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'phone',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'phoneCountryPrefix',
    type: 'varchar',
    nullable: true,
    maxLength: 4,
  },
  {
    name: 'phoneSanitized',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'mobile',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'mobileCountryPrefix',
    type: 'varchar',
    nullable: true,
    maxLength: 4,
  },
  {
    name: 'mobileSanitized',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'isPrincipal',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'isUser',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'accountId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'account',
    type: 'relation',
    cardinality: 'one',
    target: () => IamAccountFieldSchema,
  },
  {
    name: 'notes',
    type: 'text',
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
