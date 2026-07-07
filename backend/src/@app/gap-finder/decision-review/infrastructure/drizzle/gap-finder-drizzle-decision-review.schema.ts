/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { gapFinderDecisionTable } from '@app/gap-finder/decision/infrastructure/drizzle/gap-finder-drizzle-decision.schema';
import {
  bigint,
  boolean,
  integer,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const gapFinderDecisionReviewTable = pgTable(
  'gap_finder_decision_review',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    decisionId: uuid('decision_id')
      .notNull()
      .references(() => gapFinderDecisionTable.id),
    horizonMonths: integer('horizon_months').notNull(),
    assetReturnPct: numeric('asset_return_pct', { precision: 8, scale: 4 }),
    sectorReturnPct: numeric('sector_return_pct', { precision: 8, scale: 4 }),
    marketReturnPct: numeric('market_return_pct', { precision: 8, scale: 4 }),
    alphaVsSectorPct: numeric('alpha_vs_sector_pct', { precision: 8, scale: 4 }),
    alphaVsMarketPct: numeric('alpha_vs_market_pct', { precision: 8, scale: 4 }),
    rangeReached: boolean('range_reached'),
    computedAt: timestamp('computed_at', { mode: 'string', withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_decision_review_row_id').on(table.rowId),
    uniqueIndex('gf_decision_review_decision_horizon').on(table.decisionId, table.horizonMonths),
  ],
);
