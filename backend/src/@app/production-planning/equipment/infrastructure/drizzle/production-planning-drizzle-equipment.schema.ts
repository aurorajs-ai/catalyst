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
    uniqueIndex('row_id_key').on(table.rowId),
    index('processes_idx').using('GIN', table.processes),
    index('production_center_id_idx').on(table.productionCenterId),
    index('room_id_idx').on(table.roomId),
  ],
);
