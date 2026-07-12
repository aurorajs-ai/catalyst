/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group-entity.aurora.yaml
 */
import { ToolsCustomFieldGroupFieldSchema } from '@app/tools/custom-field-group';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsCustomFieldGroupEntity, derived from cliter/tools/custom-field-group-entity.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsCustomFieldGroupEntityFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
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
    name: 'entityType',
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
