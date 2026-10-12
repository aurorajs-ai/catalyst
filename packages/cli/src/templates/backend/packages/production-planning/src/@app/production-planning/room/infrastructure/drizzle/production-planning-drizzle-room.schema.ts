/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { bigint, index, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const productionPlanningRoomTable = pgTable(
  'production_planning_room',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    productionCenterId: uuid('production_center_id').notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('production_planning_room_row_id').on(table.rowId),
    index('production_planning_room_production_center_id').on(table.productionCenterId),
  ],
);
