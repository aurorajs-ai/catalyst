/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import {
  bigint,
  index,
  json,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const sapIntegrationSapSyncErrorTable = pgTable(
  'sap_integration_sap_sync_error',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    source: varchar('source').notNull(),
    entityType: varchar('entity_type', { length: 128 }).notNull(),
    entityKey: varchar('entity_key', { length: 255 }),
    stage: varchar('stage').notNull(),
    errorMessage: text('error_message').notNull(),
    payload: json('payload'),
    eventId: varchar('event_id', { length: 128 }),
    connectionId: varchar('connection_id', { length: 64 }),
    occurredAt: timestamp('occurred_at', { mode: 'string', withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('sap_integration_sap_sync_error_row_id').on(table.rowId),
    index('sap_integration_sap_sync_error_source').on(table.source),
    index('sap_integration_sap_sync_error_entity_type').on(table.entityType),
  ],
);
