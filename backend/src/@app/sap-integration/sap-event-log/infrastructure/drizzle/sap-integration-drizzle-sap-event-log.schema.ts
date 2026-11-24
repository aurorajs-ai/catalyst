/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import {
  bigint,
  index,
  integer,
  json,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const sapIntegrationSapEventLogTable = pgTable(
  'sap_integration_sap_event_log',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    eventId: varchar('event_id', { length: 128 }).notNull(),
    type: varchar('type', { length: 255 }).notNull(),
    time: timestamp('time', { mode: 'string', withTimezone: true }).notNull(),
    source: varchar('source', { length: 510 }).notNull(),
    payload: json('payload'),
    status: varchar('status').notNull().default('RECEIVED'),
    attempts: integer('attempts').notNull().default(0),
    lastAttemptAt: timestamp('last_attempt_at', { mode: 'string', withTimezone: true }),
    connectionId: varchar('connection_id', { length: 64 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('sap_integration_sap_event_log_row_id').on(table.rowId),
    uniqueIndex('sap_integration_sap_event_log_event_id').on(table.eventId),
    index('sap_integration_sap_event_log_status').on(table.status),
  ],
);
