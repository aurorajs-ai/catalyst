/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerFieldSchema } from '@app/business-partner-portal/business-partner/domain/index.js';
import { BusinessPartnerPortalLegalEntityContactFieldSchema } from '@app/business-partner-portal/legal-entity-contact/domain/index.js';
import { BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema } from '@app/business-partner-portal/legal-entity-extraction-field/domain/index.js';
import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js';
import { CommonAdministrativeAreaLevel2FieldSchema } from '@app/common/administrative-area-level-2/domain/index.js';
import { CommonAdministrativeAreaLevel3FieldSchema } from '@app/common/administrative-area-level-3/domain/index.js';
import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js';
import { ToolsFileStorageFieldSchema } from '@app/tools/file-storage/domain/index.js';
import { ToolsMailboxFieldSchema } from '@app/tools/mailbox/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for BusinessPartnerPortalLegalEntity, derived from blueprint/business-partner-portal/legal-entity.module.yaml.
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
    name: 'rowId',
    type: 'bigint',
    nullable: false,
    readOnly: true,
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
    name: 'mailboxId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'mailbox',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsMailboxFieldSchema,
  },
  {
    name: 'archiveFileStorageId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'archiveFileStorage',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsFileStorageFieldSchema,
  },
  {
    name: 'sendWithUnmatchedTaxes',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'sendWithAmbiguousTaxes',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'rowAmountTolerance',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'totalAmountTolerance',
    type: 'decimal',
    nullable: false,
    decimals: [12, 2],
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'businessPartners',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalBusinessPartnerFieldSchema,
  },
  {
    name: 'meta',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'contacts',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalLegalEntityContactFieldSchema,
  },
  {
    name: 'extractionFields',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema,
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
  {
    name: 'customFieldValues',
    type: 'relation',
    cardinality: 'many',
    target: () => BusinessPartnerPortalLegalEntityCustomFieldValueFieldSchema,
  },
];

/**
 * FieldSchema for the BusinessPartnerPortalLegalEntityCustomFieldValue satellite table
 * (hasCustomFields: true — design.md D2, point 5). Referenced by the
 * `customFieldValues` relation entry above so @Format/@ApplySchema recurse
 * into value rows.
 */
export const BusinessPartnerPortalLegalEntityCustomFieldValueFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
  },
  {
    name: 'rowId',
    type: 'bigint',
    nullable: false,
  },
  {
    name: 'legalEntityId',
    type: 'id',
    nullable: false,
  },
  {
    name: 'definitionId',
    type: 'id',
    nullable: false,
  },
  {
    name: 'valueText',
    type: 'text',
    nullable: true,
  },
  {
    name: 'valueNumber',
    type: 'decimal',
    nullable: true,
  },
  {
    name: 'valueDate',
    type: 'date',
    nullable: true,
  },
  {
    name: 'valueBoolean',
    type: 'boolean',
    nullable: true,
  },
  {
    name: 'valueOptionId',
    type: 'id',
    nullable: true,
  },
  {
    name: 'valueOptionIds',
    type: 'array',
    nullable: true,
  },
  {
    name: 'valueEncrypted',
    type: 'encrypted',
    nullable: true,
  },
  {
    name: 'createdAt',
    type: 'timestamp',
    nullable: true,
  },
  {
    name: 'updatedAt',
    type: 'timestamp',
    nullable: true,
  },
];
