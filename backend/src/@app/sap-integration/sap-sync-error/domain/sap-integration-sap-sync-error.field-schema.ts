/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for SapIntegrationSapSyncError, derived from blueprint/sap-integration/sap-sync-error.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const SapIntegrationSapSyncErrorFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'source',
    type: 'enum',
    nullable: false,
    enumOptions: ['EVENT_MESH', 'POLLING'],
  },
  {
    name: 'entityType',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'entityKey',
    type: 'varchar',
    nullable: true,
    maxLength: 255,
  },
  {
    name: 'stage',
    type: 'enum',
    nullable: false,
    enumOptions: ['FETCH', 'PROJECT'],
  },
  {
    name: 'errorMessage',
    type: 'text',
    nullable: false,
    rules: { minLength: 1 },
  },
  {
    name: 'payload',
    type: 'json',
    nullable: true,
  },
  {
    name: 'eventId',
    type: 'varchar',
    nullable: true,
    maxLength: 128,
  },
  {
    name: 'connectionId',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'occurredAt',
    type: 'dateTime',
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
