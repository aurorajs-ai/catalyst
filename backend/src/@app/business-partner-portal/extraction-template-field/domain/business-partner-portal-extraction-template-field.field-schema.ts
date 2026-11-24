/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalExtractionFieldFieldSchema } from '@app/business-partner-portal/extraction-field/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalExtractionTemplateField, derived from blueprint/business-partner-portal/extraction-template-field.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalExtractionTemplateFieldFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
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
