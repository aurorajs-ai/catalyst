/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import {
  bigint,
  boolean,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const hubAppTable = pgTable(
  'hub_app',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    description: text('description'),
    url: varchar('url', { length: 2046 }).notNull(),
    icon: varchar('icon', { length: 2046 }),
    color: varchar('color', { length: 8 }),
    sort: smallint('sort'),
    applicationId: uuid('application_id').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('row_id_key').on(table.rowId),
    uniqueIndex('code_key').on(table.code),
    uniqueIndex('application_id_key').on(table.applicationId),
  ],
);
