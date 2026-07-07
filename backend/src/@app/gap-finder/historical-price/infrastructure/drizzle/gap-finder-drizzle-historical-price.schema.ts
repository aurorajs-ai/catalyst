/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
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

export const gapFinderHistoricalPriceTable = pgTable(
  'gap_finder_historical_price',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    companyId: uuid('company_id')
      .notNull()
      .references(() => gapFinderCompanyTable.id),
    priceDate: timestamp('price_date', { mode: 'string', withTimezone: true }).notNull(),
    close: numeric('close', { precision: 12, scale: 4 }).notNull(),
    marketCap: numeric('market_cap', { precision: 18, scale: 2 }),
    source: varchar('source', { length: 64 }),
    ingestedAt: timestamp('ingested_at', { mode: 'string', withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_historical_price_row_id').on(table.rowId),
    uniqueIndex('gf_historical_price_company_date').on(table.companyId, table.priceDate),
  ],
);
