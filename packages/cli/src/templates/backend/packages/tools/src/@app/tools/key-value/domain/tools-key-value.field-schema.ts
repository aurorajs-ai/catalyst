/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsKeyValue, derived from blueprint/tools/key-value.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsKeyValueFieldSchema: FieldSchema[] = [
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
    name: 'type',
    type: 'enum',
    nullable: false,
    enumOptions: [
      'ARRAY',
      'BOOLEAN',
      'DATE',
      'NUMBER',
      'OBJECT',
      'SECRET',
      'STRING',
      'TIME',
      'TIMESTAMP',
    ],
  },
  {
    name: 'value',
    type: 'text',
    nullable: true,
  },
  {
    name: 'isCached',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'description',
    type: 'text',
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
