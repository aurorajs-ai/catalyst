/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog-multiple-select-item.module.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const fixtureRelationHostDialogMultipleSelectItemTable = pgTable(
  'fixture_relation_host_dialog_multiple_select_item',
  {
    relationHostDialogId: uuid('relation_host_dialog_id').notNull(),
    multipleSelectItemId: uuid('multiple_select_item_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.relationHostDialogId, table.multipleSelectItemId] })],
);
