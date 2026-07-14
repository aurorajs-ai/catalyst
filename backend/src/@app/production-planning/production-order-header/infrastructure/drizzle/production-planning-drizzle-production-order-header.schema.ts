/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import {
  bigint,
  index,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const productionPlanningProductionOrderHeaderTable = pgTable(
  'production_planning_production_order_header',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    productionCenterId: uuid('production_center_id').notNull(),
    code: varchar('code', { length: 36 }),
    status: varchar('status').notNull().default('PENDING'),
    productId: uuid('product_id').notNull(),
    estimatedStartDate: timestamp('estimated_start_date', { mode: 'string', withTimezone: true }),
    estimatedEndDate: timestamp('estimated_end_date', { mode: 'string', withTimezone: true }),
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
    uniqueIndex('production_planning_production_order_header_row_id').on(table.rowId),
    index('pp_prod_order_header_prod_center_id').on(table.productionCenterId),
    uniqueIndex('production_planning_production_order_header_code').on(table.code),
    index('production_planning_production_order_header_status').on(table.status),
    index('production_planning_production_order_header_product_id').on(table.productId),
  ],
);
