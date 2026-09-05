/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { bigint, char, index, pgTable, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

export const billerBillingPeriodTable = pgTable(
  'biller_billing_period',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    period: char('period', { length: 6 }).notNull(),
    currentBillingRunId: uuid('current_billing_run_id').notNull(),
    billedAt: timestamp('billed_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_billing_period_row_id').on(table.rowId),
    uniqueIndex('biller_billing_period_period').on(table.period),
    index('biller_billing_period_current_billing_run_id').on(table.currentBillingRunId),
  ],
);
