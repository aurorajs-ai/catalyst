/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import {
  bigint,
  char,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const billerBillingRunTable = pgTable(
  'biller_billing_run',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    period: char('period', { length: 6 }).notNull(),
    billingCycleId: uuid('billing_cycle_id').notNull(),
    reservedPeriod: char('reserved_period', { length: 6 }),
    state: varchar('state').notNull().default('CREATED'),
    launchedByAccountId: uuid('launched_by_account_id').notNull(),
    customersTotal: integer('customers_total').notNull().default(0),
    customersOk: integer('customers_ok').notNull().default(0),
    customersFailed: integer('customers_failed').notNull().default(0),
    invoicesCreated: integer('invoices_created').notNull().default(0),
    parameters: jsonb('parameters').notNull(),
    failureReason: text('failure_reason'),
    startedAt: timestamp('started_at', { mode: 'string', withTimezone: true }),
    finishedAt: timestamp('finished_at', { mode: 'string', withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_billing_run_row_id').on(table.rowId),
    index('biller_billing_run_period').on(table.period),
    index('biller_billing_run_billing_cycle_id').on(table.billingCycleId),
    uniqueIndex('biller_billing_run_reserved_period_billing_cycle_id').on(
      table.reservedPeriod,
      table.billingCycleId,
    ),
    index('biller_billing_run_state').on(table.state),
    index('biller_billing_run_launched_by_account_id').on(table.launchedByAccountId),
  ],
);
