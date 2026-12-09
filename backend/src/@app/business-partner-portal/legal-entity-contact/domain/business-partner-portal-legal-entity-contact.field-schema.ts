/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { CommonLangFieldSchema } from '@app/common/lang/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalLegalEntityContact, derived from blueprint/business-partner-portal/legal-entity-contact.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const BusinessPartnerPortalLegalEntityContactFieldSchema: FieldSchema[] = [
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
  },
  {
    name: 'legalEntity',
    type: 'relation',
    cardinality: 'one',
    target: () => BusinessPartnerPortalLegalEntityFieldSchema,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'email',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'langId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'lang',
    type: 'relation',
    cardinality: 'one',
    target: () => CommonLangFieldSchema,
  },
  {
    name: 'notificationTypes',
    type: 'array',
    nullable: true,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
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
