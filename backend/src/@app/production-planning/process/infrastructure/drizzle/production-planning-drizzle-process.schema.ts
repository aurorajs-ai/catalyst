/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import {
  bigint,
  boolean,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const productionPlanningProcessTable = pgTable(
  'production_planning_process',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    isWeightRequired: boolean('is_weight_required').notNull().default(false),
    isEquipmentRequired: boolean('is_equipment_required').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [uniqueIndex('production_planning_process_row_id').on(table.rowId)],
);
