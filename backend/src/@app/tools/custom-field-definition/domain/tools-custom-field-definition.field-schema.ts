/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-definition.aurora.yaml
 */
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsCustomFieldDefinition, derived from cliter/tools/custom-field-definition.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsCustomFieldDefinitionFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'key',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
  },
  {
    name: 'groupId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'group',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsCustomFieldGroupFieldSchema,
  },
  {
    name: 'labelI18N',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'searchText',
    type: 'text',
    nullable: true,
  },
  {
    name: 'translatedLocales',
    type: 'array',
    nullable: true,
  },
  {
    name: 'type',
    type: 'enum',
    nullable: false,
    enumOptions: ['TEXT', 'NUMBER', 'DATE', 'BOOLEAN', 'SELECT', 'MULTISELECT'],
  },
  {
    name: 'scale',
    type: 'smallint',
    nullable: true,
  },
  {
    name: 'required',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'searchable',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'filterable',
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
