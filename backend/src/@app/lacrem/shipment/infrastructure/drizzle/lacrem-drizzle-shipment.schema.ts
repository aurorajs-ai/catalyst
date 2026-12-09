/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import {
  bigint,
  index,
  integer,
  json,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const lacremShipmentTable = pgTable(
  'lacrem_shipment',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    executedAt: timestamp('executed_at', { mode: 'string', withTimezone: true }).notNull(),
    status: varchar('status').notNull(),
    attemptNumber: integer('attempt_number').notNull().default(1),
    payload: json('payload'),
    response: text('response'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('lacrem_shipment_row_id').on(table.rowId),
    index('lacrem_shipment_executed_at').on(table.executedAt),
    index('lacrem_shipment_status').on(table.status),
  ],
);
