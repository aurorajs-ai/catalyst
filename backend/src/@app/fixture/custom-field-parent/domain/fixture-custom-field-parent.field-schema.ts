/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldChildFieldSchema } from '@app/fixture/custom-field-child/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for FixtureCustomFieldParent, derived from blueprint/fixture/custom-field-parent.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const FixtureCustomFieldParentFieldSchema: FieldSchema[] = [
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
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'children',
    type: 'relation',
    cardinality: 'many',
    target: () => FixtureCustomFieldChildFieldSchema,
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
    name: 'customFieldParentI18n',
    type: 'relation',
    cardinality: 'many',
    target: () => FixtureCustomFieldParentI18nFieldSchema,
  },
  {
    name: 'customFieldValues',
    type: 'relation',
    cardinality: 'many',
    target: () => FixtureCustomFieldParentCustomFieldValueFieldSchema,
  },
];

/**
 * FieldSchema for the FixtureCustomFieldParentCustomFieldValue satellite table
 * (hasCustomFields: true — design.md D2, point 5). Referenced by the
 * `customFieldValues` relation entry above so @Format/@ApplySchema recurse
 * into value rows.
 */
export const FixtureCustomFieldParentCustomFieldValueFieldSchema: FieldSchema[] = [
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
    name: 'customFieldParentId',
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

/**
 * FieldSchema for the FixtureCustomFieldParentI18n companion table (i18nStrategy: table).
 * Target of the `customFieldParentI18n` relation above: the repository only lets a query
 * traverse relations declared here. The companion's own relation back to the parent is
 * deliberately not declared.
 */
export const FixtureCustomFieldParentI18nFieldSchema: FieldSchema[] = [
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
    name: 'customFieldParentId',
    type: 'id',
    nullable: false,
  },
  {
    name: 'langId',
    type: 'id',
    nullable: false,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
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
