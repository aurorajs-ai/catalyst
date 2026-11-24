/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import {
  bigint,
  index,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const sapIntegrationSapSyncStateTable = pgTable(
  'sap_integration_sap_sync_state',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    connectionId: varchar('connection_id', { length: 64 }),
    entityType: varchar('entity_type', { length: 128 }).notNull(),
    lastSyncAt: timestamp('last_sync_at', { mode: 'string', withTimezone: true }),
    processedCount: integer('processed_count').notNull().default(0),
    failedCount: integer('failed_count').notNull().default(0),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('sap_integration_sap_sync_state_row_id').on(table.rowId),
    index('sap_integration_sap_sync_state_connection_id').on(table.connectionId),
    index('sap_integration_sap_sync_state_entity_type').on(table.entityType),
  ],
);
