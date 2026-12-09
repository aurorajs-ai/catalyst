/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsFileStorage, derived from blueprint/tools/file-storage.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsFileStorageFieldSchema: FieldSchema[] = [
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
    name: 'name',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'provider',
    type: 'enum',
    nullable: false,
    enumOptions: ['SFTP'],
  },
  {
    name: 'secret',
    type: 'encrypted',
    nullable: false,
    maxLength: 4096,
    rules: { minLength: 1 },
  },
  {
    name: 'status',
    type: 'enum',
    nullable: false,
    enumOptions: ['CONFIGURED', 'CONNECTION_ERROR', 'VERIFIED'],
    readOnly: true,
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
