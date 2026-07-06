/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import {
  bigint,
  integer,
  jsonb,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderSentimentSnapshotTable = pgTable(
  'gap_finder_sentiment_snapshot',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    scope: varchar('scope').notNull(),
    scopeKey: varchar('scope_key', { length: 36 }).notNull(),
    snapshotDate: timestamp('snapshot_date', { mode: 'string', withTimezone: true }).notNull(),
    vix: numeric('vix', { precision: 10, scale: 4 }),
    vixTermRatio: numeric('vix_term_ratio', { precision: 10, scale: 4 }),
    putCall: numeric('put_call', { precision: 10, scale: 4 }),
    aaiiSpread: numeric('aaii_spread', { precision: 10, scale: 4 }),
    hySpread: numeric('hy_spread', { precision: 10, scale: 4 }),
    breadthPctAbove200Ma: numeric('breadth_pct_above_200_ma', { precision: 10, scale: 4 }),
    relStrength3M: numeric('rel_strength_3_m', { precision: 10, scale: 4 }),
    etfFlows1M: numeric('etf_flows_1_m', { precision: 10, scale: 4 }),
    newsSentiment: numeric('news_sentiment', { precision: 10, scale: 4 }),
    socialBullRatio: numeric('social_bull_ratio', { precision: 10, scale: 4 }),
    mentionVolume: integer('mention_volume'),
    shortInterestPct: numeric('short_interest_pct', { precision: 10, scale: 4 }),
    daysToCover: numeric('days_to_cover', { precision: 10, scale: 4 }),
    ivRank: numeric('iv_rank', { precision: 10, scale: 4 }),
    revisionRatio: numeric('revision_ratio', { precision: 10, scale: 4 }),
    insiderNetBuys: integer('insider_net_buys'),
    compositeScore: numeric('composite_score', { precision: 10, scale: 4 }),
    percentile1Y: numeric('percentile_1_y', { precision: 10, scale: 4 }),
    raw: jsonb('raw'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_sentiment_snapshot_row_id').on(table.rowId),
    uniqueIndex('gf_sentiment_snapshot_scope_key_date').on(
      table.scope,
      table.scopeKey,
      table.snapshotDate,
    ),
  ],
);
