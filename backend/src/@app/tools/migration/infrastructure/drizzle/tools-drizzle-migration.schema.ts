/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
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

export const toolsMigrationTable = pgTable(
  'tools_migration',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    isActive: boolean('is_active').notNull().default(false),
    isExecuted: boolean('is_executed').notNull().default(false),
    upScript: text('up_script'),
    downScript: text('down_script'),
    executionOrder: smallint('execution_order'),
    executedAt: timestamp('executed_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_migration_row_id').on(table.rowId),
    uniqueIndex('tools_migration_name_unique').on(table.name),
  ],
);
