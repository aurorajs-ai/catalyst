/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for SapIntegrationSapSyncState, derived from blueprint/sap-integration/sap-sync-state.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const SapIntegrationSapSyncStateFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'connectionId',
    type: 'varchar',
    nullable: true,
    maxLength: 64,
  },
  {
    name: 'entityType',
    type: 'varchar',
    nullable: false,
    maxLength: 128,
    rules: { minLength: 1 },
  },
  {
    name: 'lastSyncAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'processedCount',
    type: 'int',
    nullable: false,
  },
  {
    name: 'failedCount',
    type: 'int',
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
