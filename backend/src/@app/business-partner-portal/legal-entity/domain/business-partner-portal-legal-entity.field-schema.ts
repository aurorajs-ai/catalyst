/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalLegalEntity, derived from cliter/business-partner-portal/legal-entity.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalLegalEntityFieldSchema: FieldSchema[] = [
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
    name: 'externalId',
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
    name: 'legalName',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'tin',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'registrationNumber',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'addressLine1',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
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
    nullable: true,
    maxLength: 128,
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
    name: 'administrativeAreaLevel2Id',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'administrativeAreaLevel3Id',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'mailboxAddress',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'mailboxCredentials',
    type: 'encrypted',
    nullable: true,
    maxLength: 1022,
  },
  {
    name: 'isConfigurationComplete',
    type: 'boolean',
    nullable: false,
    readOnly: true,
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
