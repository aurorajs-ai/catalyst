/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import {
  bigint,
  index,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const productionPlanningEquipmentTable = pgTable(
  'production_planning_equipment',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    processes: jsonb('processes').array().notNull(),
    type: varchar('type').notNull(),
    productionCenterId: uuid('production_center_id').notNull(),
    roomId: uuid('room_id'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('production_planning_equipment_row_id').on(table.rowId),
    index('production_planning_equipment_processes').using('GIN', table.processes),
    index('production_planning_equipment_production_center_id').on(table.productionCenterId),
    index('production_planning_equipment_room_id').on(table.roomId),
  ],
);
