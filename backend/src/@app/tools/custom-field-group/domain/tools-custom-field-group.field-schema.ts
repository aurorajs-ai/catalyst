/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsCustomFieldGroup, derived from blueprint/tools/custom-field-group.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsCustomFieldGroupFieldSchema: FieldSchema[] = [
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
    name: 'labelI18n',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'sort',
    type: 'smallint',
    nullable: true,
  },
  {
    name: 'icon',
    type: 'varchar',
    nullable: true,
    maxLength: 2046,
  },
  {
    name: 'isTab',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'headerClasses',
    type: 'varchar',
    nullable: true,
    maxLength: 510,
  },
  {
    name: 'entityTypes',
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
