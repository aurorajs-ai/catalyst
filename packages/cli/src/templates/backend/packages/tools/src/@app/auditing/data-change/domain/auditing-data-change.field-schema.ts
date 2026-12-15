/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AuditingDataChange, derived from blueprint/auditing/data-change.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AuditingDataChangeFieldSchema: FieldSchema[] = [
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
    name: 'event',
    type: 'enum',
    nullable: false,
    enumOptions: [
      'CREATED',
      'BULK_CREATED',
      'UPDATED',
      'BULK_UPDATED',
      'UPSERTED',
      'DELETED',
      'BULK_DELETED',
    ],
  },
  {
    name: 'modelPath',
    type: 'varchar',
    nullable: false,
    maxLength: 1022,
    rules: { minLength: 1 },
  },
  {
    name: 'modelName',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'auditableId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'oldValue',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'newValue',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'actorKind',
    type: 'enum',
    nullable: true,
    enumOptions: ['ACCOUNT', 'SYSTEM', 'ANONYMOUS'],
  },
  {
    name: 'actorId',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'impersonatedBy',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'tenantIds',
    type: 'array',
    nullable: false,
  },
  {
    name: 'correlationId',
    type: 'varchar',
    nullable: false,
    maxLength: 255,
    rules: { minLength: 1 },
  },
  {
    name: 'createdAt',
    type: 'dateTime',
    nullable: false,
  },
];
