/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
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

export const gapFinderAnnualFinancialTable = pgTable(
  'gap_finder_annual_financial',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    companyId: uuid('company_id')
      .notNull()
      .references(() => gapFinderCompanyTable.id),
    fiscalYear: integer('fiscal_year').notNull(),
    revenue: numeric('revenue', { precision: 18, scale: 2 }),
    ebitda: numeric('ebitda', { precision: 18, scale: 2 }),
    ebit: numeric('ebit', { precision: 18, scale: 2 }),
    netIncome: numeric('net_income', { precision: 18, scale: 2 }),
    fcf: numeric('fcf', { precision: 18, scale: 2 }),
    totalDebt: numeric('total_debt', { precision: 18, scale: 2 }),
    netDebt: numeric('net_debt', { precision: 18, scale: 2 }),
    cash: numeric('cash', { precision: 18, scale: 2 }),
    equity: numeric('equity', { precision: 18, scale: 2 }),
    sharesOutstanding: numeric('shares_outstanding', { precision: 18, scale: 2 }),
    grossMargin: numeric('gross_margin', { precision: 10, scale: 4 }),
    ebitdaMargin: numeric('ebitda_margin', { precision: 10, scale: 4 }),
    netMargin: numeric('net_margin', { precision: 10, scale: 4 }),
    roic: numeric('roic', { precision: 10, scale: 4 }),
    roe: numeric('roe', { precision: 10, scale: 4 }),
    filingDate: timestamp('filing_date', { mode: 'string', withTimezone: true }),
    fiscalPeriodEnd: timestamp('fiscal_period_end', { mode: 'string', withTimezone: true }),
    reportedCurrency: varchar('reported_currency', { length: 8 }),
    source: varchar('source', { length: 64 }),
    ingestedAt: timestamp('ingested_at', { mode: 'string', withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_annual_financial_row_id').on(table.rowId),
    uniqueIndex('gf_annual_financial_company_year').on(table.companyId, table.fiscalYear),
  ],
);
