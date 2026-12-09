/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js';
import { CommonAdministrativeAreaLevel2FieldSchema } from '@app/common/administrative-area-level-2/domain/index.js';
import { CommonAdministrativeAreaLevel3FieldSchema } from '@app/common/administrative-area-level-3/domain/index.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalPartnerAddress, derived from blueprint/business-partner-portal/partner-address.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalPartnerAddressFieldSchema: FieldSchema[] = [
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
    name: 'type',
    type: 'enum',
    nullable: false,
    enumOptions: ['BILLING', 'SHIPPING', 'OFFICE', 'WAREHOUSE', 'HEADQUARTERS', 'OTHER'],
  },
  {
    name: 'label',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'addressLine1',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'addressLine2',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'city',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'postalCode',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'countryId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'country',
    type: 'relation',
    cardinality: 'one',
    target: () => CommonCountryFieldSchema,
  },
  {
    name: 'administrativeAreaLevel1Id',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'administrativeAreaLevel1',
    type: 'relation',
    cardinality: 'one',
    target: () => CommonAdministrativeAreaLevel1FieldSchema,
  },
  {
    name: 'administrativeAreaLevel2Id',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'administrativeAreaLevel2',
    type: 'relation',
    cardinality: 'one',
    target: () => CommonAdministrativeAreaLevel2FieldSchema,
  },
  {
    name: 'administrativeAreaLevel3Id',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'administrativeAreaLevel3',
    type: 'relation',
    cardinality: 'one',
    target: () => CommonAdministrativeAreaLevel3FieldSchema,
  },
  {
    name: 'latitude',
    type: 'decimal',
    nullable: true,
    decimals: [9, 7],
  },
  {
    name: 'longitude',
    type: 'decimal',
    nullable: true,
    decimals: [10, 7],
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
