/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldParentFieldSchema } from '@app/fixture/custom-field-parent/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for FixtureCustomFieldChild, derived from blueprint/fixture/custom-field-child.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const FixtureCustomFieldChildFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'parentId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'parent',
    type: 'relation',
    cardinality: 'one',
    target: () => FixtureCustomFieldParentFieldSchema,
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
    target: () => FixtureCustomFieldChildCustomFieldValueFieldSchema,
  },
];

/**
 * FieldSchema for the FixtureCustomFieldChildCustomFieldValue satellite table
 * (hasCustomFields: true — design.md D2, point 5). Referenced by the
 * `customFieldValues` relation entry above so @Format/@ApplySchema recurse
 * into value rows.
 */
export const FixtureCustomFieldChildCustomFieldValueFieldSchema: FieldSchema[] = [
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
    name: 'customFieldChildId',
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
