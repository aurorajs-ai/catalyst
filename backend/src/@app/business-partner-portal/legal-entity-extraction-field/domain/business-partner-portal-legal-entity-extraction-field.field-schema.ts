/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalExtractionFieldFieldSchema } from '@app/business-partner-portal/extraction-field/domain/index.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalLegalEntityExtractionField, derived from blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'legalEntityId',
    type: 'id',
    nullable: false,
    maxLength: 36,
    createOnly: true,
  },
  {
    name: 'legalEntity',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalLegalEntityFieldSchema,
  },
  {
    name: 'extractionFieldId',
    type: 'id',
    nullable: false,
    maxLength: 36,
    createOnly: true,
  },
  {
    name: 'extractionField',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalExtractionFieldFieldSchema,
  },
  {
    name: 'isRequired',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'context',
    type: 'text',
    nullable: true,
  },
  {
    name: 'admittedValues',
    type: 'array',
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
