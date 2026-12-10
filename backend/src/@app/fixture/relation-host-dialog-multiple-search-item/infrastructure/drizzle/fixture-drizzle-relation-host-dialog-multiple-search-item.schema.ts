/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog-multiple-search-item.module.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const fixtureRelationHostDialogMultipleSearchItemTable = pgTable(
  'fixture_relation_host_dialog_multiple_search_item',
  {
    relationHostDialogId: uuid('relation_host_dialog_id').notNull(),
    multipleSearchItemId: uuid('multiple_search_item_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.relationHostDialogId, table.multipleSearchItemId] })],
);
