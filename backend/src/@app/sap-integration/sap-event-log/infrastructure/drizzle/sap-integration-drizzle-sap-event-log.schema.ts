/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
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
    rowId: bigint('row_id', { mode: 'number' }).notNull(),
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
    uniqueIndex('row_id_key').on(table.rowId),
    uniqueIndex('event_id_key').on(table.eventId),
    index('status_idx').on(table.status),
  ],
);
