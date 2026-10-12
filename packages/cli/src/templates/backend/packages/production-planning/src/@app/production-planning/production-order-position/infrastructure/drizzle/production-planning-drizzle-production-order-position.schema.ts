/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { productionPlanningProductionOrderHeaderTable } from '@app/production-planning/production-order-header/infrastructure/drizzle/production-planning-drizzle-production-order-header.schema.js';
import {
  bigint,
  index,
  integer,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const productionPlanningProductionOrderPositionTable = pgTable(
  'production_planning_production_order_position',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    productionOrderHeaderId: uuid('production_order_header_id')
      .notNull()
      .references(() => productionPlanningProductionOrderHeaderTable.id),
    status: varchar('status').notNull().default('PENDING'),
    code: varchar('code', { length: 36 }),
    batch: varchar('batch', { length: 64 }),
    roomIds: uuid('room_ids').array(),
    equipments: jsonb('equipments'),
    startDate: timestamp('start_date', { mode: 'string', withTimezone: true }),
    endDate: timestamp('end_date', { mode: 'string', withTimezone: true }),
    totalEstimatedWeight: integer('total_estimated_weight'),
    totalWeight: integer('total_weight'),
    totalProcessedWeight: integer('total_processed_weight'),
    totalDuration: integer('total_duration'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('production_planning_production_order_position_row_id').on(table.rowId),
    index('pp_po_position_production_order_position_header_id').on(table.productionOrderHeaderId),
    index('production_planning_production_order_position_status').on(table.status),
    uniqueIndex('production_planning_production_order_position_code').on(table.code),
    index('production_planning_production_order_position_room_ids').using('GIN', table.roomIds),
    index('production_planning_production_order_position_equipments').using(
      'GIN',
      table.equipments,
    ),
  ],
);
