/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import {
  bigint,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderBacktestRunTable = pgTable(
  'gap_finder_backtest_run',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    engineVersion: varchar('engine_version', { length: 16 }).notNull(),
    universe: varchar('universe', { length: 255 }).notNull(),
    periodStart: timestamp('period_start', { mode: 'string', withTimezone: true }).notNull(),
    periodEnd: timestamp('period_end', { mode: 'string', withTimezone: true }).notNull(),
    rebalance: varchar('rebalance', { length: 16 }).notNull().default('QUARTERLY'),
    params: jsonb('params'),
    status: varchar('status').notNull().default('QUEUED'),
    currentStep: varchar('current_step', { length: 64 }),
    error: text('error'),
    startedAt: timestamp('started_at', { mode: 'string', withTimezone: true }).notNull(),
    finishedAt: timestamp('finished_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_backtest_run_row_id').on(table.rowId),
    index('gap_finder_backtest_run_engine_version').on(table.engineVersion),
    index('gap_finder_backtest_run_status').on(table.status),
  ],
);
