/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { productionPlanningProductionOrderPositionTable } from '@app/production-planning/production-order-position/infrastructure/drizzle/production-planning-drizzle-production-order-position.schema.js';
import {
  bigint,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const productionPlanningProductionOrderPositionEventTable = pgTable(
  'production_planning_production_order_position_event',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    productionOrderPositionId: uuid('production_order_position_id')
      .notNull()
      .references(() => productionPlanningProductionOrderPositionTable.id),
    accountId: uuid('account_id'),
    status: varchar('status').notNull().default('IN_PROGRESS'),
    processId: uuid('process_id').notNull(),
    roomId: uuid('room_id'),
    equipmentId: uuid('equipment_id'),
    startAt: timestamp('start_at', { mode: 'string', withTimezone: true }),
    endAt: timestamp('end_at', { mode: 'string', withTimezone: true }),
    typeStop: varchar('type_stop').notNull().default('WORK_STOP'),
    issueTypeId: uuid('issue_type_id'),
    totalDuration: integer('total_duration'),
    totalWeight: integer('total_weight'),
    observations: text('observations'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('production_planning_production_order_position_event_row_id').on(table.rowId),
    index('pp_po_position_production_order_event_position_id').on(table.productionOrderPositionId),
    index('pp_po_pos_event_account_id').on(table.accountId),
    index('production_planning_production_order_position_event_status').on(table.status),
    index('pp_po_pos_event_process_id').on(table.processId),
    index('production_planning_production_order_position_event_room_id').on(table.roomId),
    index('pp_po_pos_event_equipment_id').on(table.equipmentId),
    index('production_planning_production_order_position_event_type_stop').on(table.typeStop),
    index('pp_po_pos_event_issue_type_id').on(table.issueTypeId),
  ],
);
