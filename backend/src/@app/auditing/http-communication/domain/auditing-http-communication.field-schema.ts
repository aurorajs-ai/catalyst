/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AuditingHttpCommunication, derived from blueprint/auditing/http-communication.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AuditingHttpCommunicationFieldSchema: FieldSchema[] = [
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
    name: 'system',
    type: 'varchar',
    nullable: false,
    maxLength: 63,
    rules: { minLength: 1 },
  },
  {
    name: 'captureLevel',
    type: 'enum',
    nullable: false,
    enumOptions: ['METADATA', 'PAYLOAD'],
  },
  {
    name: 'method',
    type: 'varchar',
    nullable: false,
    maxLength: 16,
    rules: { minLength: 1 },
  },
  {
    name: 'url',
    type: 'varchar',
    nullable: false,
    maxLength: 2046,
    rules: { minLength: 1 },
  },
  {
    name: 'status',
    type: 'smallint',
    nullable: true,
  },
  {
    name: 'durationMs',
    type: 'int',
    nullable: false,
  },
  {
    name: 'error',
    type: 'text',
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
    name: 'businessKey',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'requestHeaders',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'responseHeaders',
    type: 'jsonb',
    nullable: true,
  },
  {
    name: 'requestBody',
    type: 'text',
    nullable: true,
  },
  {
    name: 'responseBody',
    type: 'text',
    nullable: true,
  },
  {
    name: 'requestBodySize',
    type: 'int',
    nullable: true,
  },
  {
    name: 'responseBodySize',
    type: 'int',
    nullable: true,
  },
  {
    name: 'requestBodyTruncated',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'responseBodyTruncated',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'startedAt',
    type: 'dateTime',
    nullable: false,
  },
  {
    name: 'createdAt',
    type: 'dateTime',
    nullable: false,
  },
];
