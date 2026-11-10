/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const productionPlanningAccountProductionOrderPositionTable = pgTable(
  'production_planning_account_production_order_position',
  {
    accountId: uuid('account_id').notNull(),
    productionOrderPositionId: uuid('production_order_position_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.accountId, table.productionOrderPositionId] })],
);
