/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const productionPlanningEquipmentProcessTable = pgTable(
  'production_planning_equipment_process',
  {
    equipmentId: uuid('equipment_id').notNull(),
    processId: uuid('process_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.equipmentId, table.processId] })],
);
