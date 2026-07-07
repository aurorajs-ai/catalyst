/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { gapFinderCompanyTable } from '@app/gap-finder/company/infrastructure/drizzle/gap-finder-drizzle-company.schema';
import {
  bigint,
  index,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderStudyTable = pgTable(
  'gap_finder_study',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    companyId: uuid('company_id')
      .notNull()
      .references(() => gapFinderCompanyTable.id),
    studyDate: timestamp('study_date', { mode: 'string', withTimezone: true }).notNull(),
    price: numeric('price', { precision: 12, scale: 4 }).notNull(),
    marketCap: numeric('market_cap', { precision: 18, scale: 2 }),
    enterpriseValue: numeric('enterprise_value', { precision: 18, scale: 2 }),
    peTtm: numeric('pe_ttm', { precision: 10, scale: 4 }),
    peFwd: numeric('pe_fwd', { precision: 10, scale: 4 }),
    evEbitda: numeric('ev_ebitda', { precision: 10, scale: 4 }),
    evSales: numeric('ev_sales', { precision: 10, scale: 4 }),
    pFcf: numeric('p_fcf', { precision: 10, scale: 4 }),
    peg: numeric('peg', { precision: 10, scale: 4 }),
    fcfYield: numeric('fcf_yield', { precision: 10, scale: 4 }),
    netDebtEbitda: numeric('net_debt_ebitda', { precision: 10, scale: 4 }),
    debtEquity: numeric('debt_equity', { precision: 10, scale: 4 }),
    interestCoverage: numeric('interest_coverage', { precision: 10, scale: 4 }),
    peerMedianPeFwd: numeric('peer_median_pe_fwd', { precision: 10, scale: 4 }),
    peerMedianEvEbitda: numeric('peer_median_ev_ebitda', { precision: 10, scale: 4 }),
    peerMedianNetDebtEbitda: numeric('peer_median_net_debt_ebitda', { precision: 10, scale: 4 }),
    sectorAvgPe: numeric('sector_avg_pe', { precision: 10, scale: 4 }),
    marketAvgPe: numeric('market_avg_pe', { precision: 10, scale: 4 }),
    marketSentimentPct: numeric('market_sentiment_pct', { precision: 10, scale: 4 }),
    sectorSentimentPct: numeric('sector_sentiment_pct', { precision: 10, scale: 4 }),
    assetSentimentPct: numeric('asset_sentiment_pct', { precision: 10, scale: 4 }),
    sentimentContext: text('sentiment_context'),
    compositeScore: numeric('composite_score', { precision: 10, scale: 4 }).notNull(),
    verdict: varchar('verdict').notNull(),
    fairValueLow: numeric('fair_value_low', { precision: 12, scale: 4 }),
    fairValueBase: numeric('fair_value_base', { precision: 12, scale: 4 }),
    fairValueHigh: numeric('fair_value_high', { precision: 12, scale: 4 }),
    upsideBasePct: numeric('upside_base_pct', { precision: 8, scale: 4 }),
    thesisSummary: text('thesis_summary'),
    sectorOutlook: text('sector_outlook'),
    fullReport: jsonb('full_report'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_study_row_id').on(table.rowId),
    index('gap_finder_study_company_id').on(table.companyId),
  ],
);
