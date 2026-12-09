/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalBusinessPartnerLegalEntity, derived from blueprint/business-partner-portal/business-partner-legal-entity.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema: FieldSchema[] = [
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
    name: 'legalEntityId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'legalEntity',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalLegalEntityFieldSchema,
  },
];
