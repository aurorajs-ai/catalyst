/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-async-multiple-item.module.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const fixtureRelationHostViewAsyncMultipleItemTable = pgTable(
  'fixture_relation_host_view_async_multiple_item',
  {
    relationHostViewId: uuid('relation_host_view_id').notNull(),
    asyncMultipleItemId: uuid('async_multiple_item_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.relationHostViewId, table.asyncMultipleItemId] })],
);
