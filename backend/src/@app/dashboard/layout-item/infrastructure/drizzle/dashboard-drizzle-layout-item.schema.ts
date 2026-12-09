/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout-item.module.yaml
 */
import { dashboardLayoutTable } from '@app/dashboard/layout/infrastructure/drizzle/dashboard-drizzle-layout.schema.js';
import {
  bigint,
  index,
  jsonb,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const dashboardLayoutItemTable = pgTable(
  'dashboard_layout_item',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    layoutId: uuid('layout_id')
      .notNull()
      .references(() => dashboardLayoutTable.id),
    widgetId: varchar('widget_id', { length: 128 }).notNull(),
    x: smallint('x').notNull(),
    y: smallint('y').notNull(),
    cols: smallint('cols').notNull(),
    rows: smallint('rows').notNull(),
    sort: smallint('sort'),
    config: jsonb('config'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('dashboard_layout_item_row_id').on(table.rowId),
    index('dashboard_layout_item_layout_id').on(table.layoutId),
  ],
);
