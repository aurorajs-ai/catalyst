/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { gapFinderCompanyTable } from '@app/gap-finder/company/infrastructure/drizzle/gap-finder-drizzle-company.schema';
import {
  bigint,
  index,
  integer,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderAnalystEstimateTable = pgTable(
  'gap_finder_analyst_estimate',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    companyId: uuid('company_id')
      .notNull()
      .references(() => gapFinderCompanyTable.id),
    targetFiscalYear: integer('target_fiscal_year').notNull(),
    estimateDate: timestamp('estimate_date', { mode: 'string', withTimezone: true }).notNull(),
    revenueEstimate: numeric('revenue_estimate', { precision: 18, scale: 2 }),
    epsEstimate: numeric('eps_estimate', { precision: 12, scale: 4 }),
    revenueEstimateHigh: numeric('revenue_estimate_high', { precision: 18, scale: 2 }),
    revenueEstimateLow: numeric('revenue_estimate_low', { precision: 18, scale: 2 }),
    analystCount: integer('analyst_count'),
    source: varchar('source', { length: 64 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_analyst_estimate_row_id').on(table.rowId),
    index('gap_finder_analyst_estimate_company_id').on(table.companyId),
  ],
);
