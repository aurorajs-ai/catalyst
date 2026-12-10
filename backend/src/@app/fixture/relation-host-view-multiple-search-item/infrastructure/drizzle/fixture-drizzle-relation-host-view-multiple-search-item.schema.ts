/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-multiple-search-item.module.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const fixtureRelationHostViewMultipleSearchItemTable = pgTable(
  'fixture_relation_host_view_multiple_search_item',
  {
    relationHostViewId: uuid('relation_host_view_id').notNull(),
    multipleSearchItemId: uuid('multiple_search_item_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.relationHostViewId, table.multipleSearchItemId] })],
);
