/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const billerBillingRunErrorTable = pgTable(
  'biller_billing_run_error',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    billingRunId: uuid('billing_run_id').notNull(),
    stage: varchar('stage').notNull(),
    customerId: uuid('customer_id'),
    jobId: varchar('job_id', { length: 64 }).notNull(),
    attempts: integer('attempts').notNull(),
    error: text('error').notNull(),
    recordedAt: timestamp('recorded_at', { mode: 'string', withTimezone: true }).notNull(),
    retriedAt: timestamp('retried_at', { mode: 'string', withTimezone: true }),
    isResolved: boolean('is_resolved').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_billing_run_error_row_id').on(table.rowId),
    index('biller_billing_run_error_billing_run_id').on(table.billingRunId),
    index('biller_billing_run_error_customer_id').on(table.customerId),
  ],
);
