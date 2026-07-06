/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { bigint, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const gapFinderCompanyTable = pgTable(
  'gap_finder_company',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    ticker: varchar('ticker', { length: 16 }).notNull(),
    name: varchar('name', { length: 255 }),
    sector: varchar('sector', { length: 128 }),
    industry: varchar('industry', { length: 128 }),
    country: varchar('country', { length: 64 }),
    cik: varchar('cik', { length: 16 }),
    isin: varchar('isin', { length: 16 }),
    fiscalYearEnd: varchar('fiscal_year_end', { length: 8 }),
    reportingCurrency: varchar('reporting_currency', { length: 8 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_company_row_id').on(table.rowId),
    uniqueIndex('gap_finder_company_ticker').on(table.ticker),
  ],
);
