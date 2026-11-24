/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import {
  bigint,
  boolean,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsKeyValueTable = pgTable(
  'tools_key_value',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    key: varchar('key', { length: 64 }).notNull(),
    type: varchar('type').notNull(),
    value: text('value'),
    isCached: boolean('is_cached').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    description: text('description'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_key_value_row_id').on(table.rowId),
    uniqueIndex('tools_key_value_key').on(table.key),
  ],
);
