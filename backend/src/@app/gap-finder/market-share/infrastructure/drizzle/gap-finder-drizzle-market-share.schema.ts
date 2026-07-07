/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { gapFinderCompanyTable } from '@app/gap-finder/company/infrastructure/drizzle/gap-finder-drizzle-company.schema';
import {
  bigint,
  integer,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderMarketShareTable = pgTable(
  'gap_finder_market_share',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    companyId: uuid('company_id')
      .notNull()
      .references(() => gapFinderCompanyTable.id),
    peerGroupHash: varchar('peer_group_hash', { length: 64 }).notNull(),
    fiscalYear: integer('fiscal_year').notNull(),
    engineVersion: varchar('engine_version', { length: 16 }).notNull(),
    revenueSharePct: numeric('revenue_share_pct', { precision: 8, scale: 4 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_market_share_row_id').on(table.rowId),
    uniqueIndex('gf_mkt_share_co_hash_year_ver').on(
      table.companyId,
      table.peerGroupHash,
      table.fiscalYear,
      table.engineVersion,
    ),
  ],
);
