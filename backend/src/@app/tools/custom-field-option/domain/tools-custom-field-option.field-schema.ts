/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { ToolsCustomFieldDefinitionFieldSchema } from '@app/tools/custom-field-definition';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsCustomFieldOption, derived from cliter/tools/custom-field-option.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsCustomFieldOptionFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'definitionId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'definition',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsCustomFieldDefinitionFieldSchema,
  },
  {
    name: 'code',
    type: 'varchar',
    nullable: false,
    maxLength: 64,
    rules: { minLength: 1 },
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
