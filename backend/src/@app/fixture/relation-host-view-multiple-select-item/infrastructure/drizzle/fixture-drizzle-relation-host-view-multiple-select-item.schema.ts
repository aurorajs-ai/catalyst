/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-multiple-select-item.module.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const fixtureRelationHostViewMultipleSelectItemTable = pgTable(
  'fixture_relation_host_view_multiple_select_item',
  {
    relationHostViewId: uuid('relation_host_view_id').notNull(),
    multipleSelectItemId: uuid('multiple_select_item_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.relationHostViewId, table.multipleSelectItemId] })],
);
