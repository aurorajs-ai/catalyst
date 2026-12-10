/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog-async-multiple-item.module.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const fixtureRelationHostDialogAsyncMultipleItemTable = pgTable(
  'fixture_relation_host_dialog_async_multiple_item',
  {
    relationHostDialogId: uuid('relation_host_dialog_id').notNull(),
    asyncMultipleItemId: uuid('async_multiple_item_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.relationHostDialogId, table.asyncMultipleItemId] })],
);
