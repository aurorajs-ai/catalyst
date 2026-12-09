/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import {
  bigint,
  boolean,
  index,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsTableViewTable = pgTable(
  'tools_table_view',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    tableId: varchar('table_id', { length: 255 }).notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    ownerAccountId: uuid('owner_account_id'),
    isShared: boolean('is_shared').notNull().default(false),
    tenantId: uuid('tenant_id'),
    isDefault: boolean('is_default').notNull().default(false),
    state: jsonb('state').notNull(),
    activeViewId: uuid('active_view_id'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_table_view_row_id').on(table.rowId),
    index('tools_table_view_table_id').on(table.tableId),
    index('tools_table_view_owner_account_id').on(table.ownerAccountId),
    index('tools_table_view_tenant_id').on(table.tenantId),
  ],
);
