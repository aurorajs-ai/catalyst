/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { gapFinderBacktestRunTable } from '@app/gap-finder/backtest-run/infrastructure/drizzle/gap-finder-drizzle-backtest-run.schema';
import { gapFinderCompanyTable } from '@app/gap-finder/company/infrastructure/drizzle/gap-finder-drizzle-company.schema';
import {
  bigint,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderBacktestResultTable = pgTable(
  'gap_finder_backtest_result',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    backtestRunId: uuid('backtest_run_id')
      .notNull()
      .references(() => gapFinderBacktestRunTable.id),
    asOf: timestamp('as_of', { mode: 'string', withTimezone: true }).notNull(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => gapFinderCompanyTable.id),
    verdict: varchar('verdict').notNull(),
    compositeScore: numeric('composite_score', { precision: 10, scale: 4 }).notNull(),
    fwdReturn6M: numeric('fwd_return_6_m', { precision: 8, scale: 4 }),
    fwdReturn12M: numeric('fwd_return_12_m', { precision: 8, scale: 4 }),
    fwdReturn24M: numeric('fwd_return_24_m', { precision: 8, scale: 4 }),
    sectorReturn12M: numeric('sector_return_12_m', { precision: 8, scale: 4 }),
    marketReturn12M: numeric('market_return_12_m', { precision: 8, scale: 4 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_backtest_result_row_id').on(table.rowId),
    uniqueIndex('gf_backtest_result_run_asof_company').on(
      table.backtestRunId,
      table.asOf,
      table.companyId,
    ),
  ],
);
