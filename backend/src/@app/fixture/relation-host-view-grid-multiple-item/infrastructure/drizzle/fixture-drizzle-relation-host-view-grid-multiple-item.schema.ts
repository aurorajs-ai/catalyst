/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const fixtureRelationHostViewGridMultipleItemTable = pgTable(
  'fixture_relation_host_view_grid_multiple_item',
  {
    relationHostViewId: uuid('relation_host_view_id').notNull(),
    gridMultipleItemId: uuid('grid_multiple_item_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.relationHostViewId, table.gridMultipleItemId] })],
);
