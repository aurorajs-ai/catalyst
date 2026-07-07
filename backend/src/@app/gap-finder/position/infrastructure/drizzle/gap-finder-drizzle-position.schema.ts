/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { gapFinderCompanyTable } from '@app/gap-finder/company/infrastructure/drizzle/gap-finder-drizzle-company.schema';
import { gapFinderDecisionTable } from '@app/gap-finder/decision/infrastructure/drizzle/gap-finder-drizzle-decision.schema';
import {
  bigint,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderPositionTable = pgTable(
  'gap_finder_position',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    companyId: uuid('company_id')
      .notNull()
      .references(() => gapFinderCompanyTable.id),
    decisionId: uuid('decision_id')
      .notNull()
      .references(() => gapFinderDecisionTable.id),
    status: varchar('status').notNull().default('OPEN'),
    openedAt: timestamp('opened_at', { mode: 'string', withTimezone: true }),
    closedAt: timestamp('closed_at', { mode: 'string', withTimezone: true }),
    exitReason: varchar('exit_reason'),
    exitKillCriterion: text('exit_kill_criterion'),
    realizedPnl: numeric('realized_pnl', { precision: 18, scale: 2 }),
    realizedPnlPct: numeric('realized_pnl_pct', { precision: 8, scale: 4 }),
    benchmarkSectorReturnPct: numeric('benchmark_sector_return_pct', { precision: 8, scale: 4 }),
    benchmarkMarketReturnPct: numeric('benchmark_market_return_pct', { precision: 8, scale: 4 }),
    alphaVsSectorPct: numeric('alpha_vs_sector_pct', { precision: 8, scale: 4 }),
    alphaVsMarketPct: numeric('alpha_vs_market_pct', { precision: 8, scale: 4 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_position_row_id').on(table.rowId),
    index('gap_finder_position_company_id').on(table.companyId),
    index('gap_finder_position_decision_id').on(table.decisionId),
    index('gap_finder_position_status').on(table.status),
  ],
);
