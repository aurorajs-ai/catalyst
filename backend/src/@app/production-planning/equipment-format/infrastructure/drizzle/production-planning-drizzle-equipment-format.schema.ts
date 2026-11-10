/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import { bigint, index, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const productionPlanningEquipmentFormatTable = pgTable(
  'production_planning_equipment_format',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    equipmentId: uuid('equipment_id').notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('production_planning_equipment_format_row_id').on(table.rowId),
    index('production_planning_equipment_format_equipment_id').on(table.equipmentId),
  ],
);
