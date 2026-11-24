/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsProcedure, derived from blueprint/tools/procedure.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsProcedureFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'type',
    type: 'enum',
    nullable: false,
    enumOptions: ['FUNCTION', 'PROCEDURE', 'TRIGGER'],
  },
  {
    name: 'version',
    type: 'int',
    nullable: false,
  },
  {
    name: 'isActive',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'isExecuted',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'isUpdated',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'upScript',
    type: 'text',
    nullable: true,
  },
  {
    name: 'downScript',
    type: 'text',
    nullable: true,
  },
  {
    name: 'sort',
    type: 'smallint',
    nullable: true,
  },
  {
    name: 'hash',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'executedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'checkedAt',
    type: 'dateTime',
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
