/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsProcedureTable = pgTable(
  'tools_procedure',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    type: varchar('type').notNull(),
    version: integer('version').notNull(),
    isActive: boolean('is_active').notNull().default(false),
    isExecuted: boolean('is_executed').notNull().default(false),
    isUpdated: boolean('is_updated').notNull().default(false),
    upScript: text('up_script'),
    downScript: text('down_script'),
    sort: smallint('sort'),
    hash: varchar('hash', { length: 64 }),
    executedAt: timestamp('executed_at', { mode: 'string', withTimezone: true }),
    checkedAt: timestamp('checked_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_procedure_row_id').on(table.rowId),
    uniqueIndex('tools_procedure_name_version_unique').on(table.name, table.version),
    index('tools_procedure_version').on(table.version),
  ],
);
