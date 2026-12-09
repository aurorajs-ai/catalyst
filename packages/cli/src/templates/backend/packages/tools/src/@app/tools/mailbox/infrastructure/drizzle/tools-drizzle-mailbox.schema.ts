/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { bigint, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const toolsMailboxTable = pgTable(
  'tools_mailbox',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    address: varchar('address', { length: 128 }).notNull(),
    senderName: varchar('sender_name', { length: 128 }),
    inboundProvider: varchar('inbound_provider'),
    inboundSecret: text('inbound_secret'),
    inboundStatus: varchar('inbound_status'),
    outboundProvider: varchar('outbound_provider'),
    outboundSecret: text('outbound_secret'),
    outboundStatus: varchar('outbound_status'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_mailbox_row_id').on(table.rowId),
    uniqueIndex('tools_mailbox_address').on(table.address),
  ],
);
