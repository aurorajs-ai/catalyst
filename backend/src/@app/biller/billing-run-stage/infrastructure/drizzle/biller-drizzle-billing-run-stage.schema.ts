/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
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

export const billerBillingRunStageTable = pgTable(
  'biller_billing_run_stage',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    billingRunId: uuid('billing_run_id').notNull(),
    stage: varchar('stage').notNull(),
    jobsTotal: integer('jobs_total').notNull().default(0),
    jobsCompleted: integer('jobs_completed').notNull().default(0),
    jobsFailed: integer('jobs_failed').notNull().default(0),
    jobsPending: integer('jobs_pending').notNull().default(0),
    startedAt: timestamp('started_at', { mode: 'string', withTimezone: true }),
    finishedAt: timestamp('finished_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('biller_billing_run_stage_row_id').on(table.rowId),
    index('biller_billing_run_stage_billing_run_id').on(table.billingRunId),
  ],
);
