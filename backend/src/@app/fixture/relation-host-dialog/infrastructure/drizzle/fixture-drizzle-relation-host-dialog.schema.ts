/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { bigint, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const fixtureRelationHostDialogTable = pgTable(
  'fixture_relation_host_dialog',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    selectItemId: uuid('select_item_id'),
    searchItemId: uuid('search_item_id'),
    asyncItemId: uuid('async_item_id'),
    gridItemId: uuid('grid_item_id'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('fixture_relation_host_dialog_row_id').on(table.rowId),
    uniqueIndex('fixture_relation_host_dialog_code').on(table.code),
  ],
);
