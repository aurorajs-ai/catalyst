/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { BusinessPartnerPortalPartnerAddressFieldSchema } from '@app/business-partner-portal/partner-address/domain/index.js';
import { BusinessPartnerPortalPartnerContactFieldSchema } from '@app/business-partner-portal/partner-contact/domain/index.js';
import { BusinessPartnerPortalPartnerExtractionFieldFieldSchema } from '@app/business-partner-portal/partner-extraction-field/domain/index.js';
import { BusinessPartnerPortalPartnerPaymentMethodFieldSchema } from '@app/business-partner-portal/partner-payment-method/domain/index.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalBusinessPartner, derived from blueprint/business-partner-portal/business-partner.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalBusinessPartnerFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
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
    name: 'externalId',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'type',
    type: 'array',
    nullable: false,
  },
  {
    name: 'tin',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'tinKeys',
    type: 'array',
    nullable: true,
    readOnly: true,
  },
  {
    name: 'purchasesFiscalPositionId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'purchasesFiscalPosition',
    type: 'relation',
    cardinality: 'one',
    target: () => FiscalPositionFieldSchema,
  },
  {
    name: 'email',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'website',
    type: 'varchar',
    nullable: true,
    maxLength: 1022,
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
    name: 'contacts',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalPartnerContactFieldSchema,
  },
  {
    name: 'extractionFields',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalPartnerExtractionFieldFieldSchema,
  },
  {
    name: 'addresses',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalPartnerAddressFieldSchema,
  },
  {
    name: 'partnerPaymentMethods',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalPartnerPaymentMethodFieldSchema,
  },
  {
    name: 'legalEntities',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalLegalEntityFieldSchema,
  },
  {
    name: 'legalEntityIds',
    type: 'array',
    nullable: false,
    rules: {
      minLength: 1,
      translationKey: 'business-partner-portal.error.businessPartnerLegalEntitiesRequired',
    },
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
