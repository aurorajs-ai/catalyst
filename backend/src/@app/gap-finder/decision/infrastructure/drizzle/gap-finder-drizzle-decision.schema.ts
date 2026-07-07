/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { gapFinderCompanyTable } from '@app/gap-finder/company/infrastructure/drizzle/gap-finder-drizzle-company.schema';
import { gapFinderStudyTable } from '@app/gap-finder/study/infrastructure/drizzle/gap-finder-drizzle-study.schema';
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

export const gapFinderDecisionTable = pgTable(
  'gap_finder_decision',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    studyId: uuid('study_id')
      .notNull()
      .references(() => gapFinderStudyTable.id),
    companyId: uuid('company_id')
      .notNull()
      .references(() => gapFinderCompanyTable.id),
    outcome: varchar('outcome').notNull(),
    comment: text('comment').notNull(),
    discardCategory: varchar('discard_category'),
    waitKind: varchar('wait_kind'),
    interestPriceLow: numeric('interest_price_low', { precision: 12, scale: 4 }),
    interestPriceHigh: numeric('interest_price_high', { precision: 12, scale: 4 }),
    ownThesis: text('own_thesis'),
    killCriteria: jsonb('kill_criteria'),
    priceAtDecision: numeric('price_at_decision', { precision: 12, scale: 4 }).notNull(),
    benchmarkSector: varchar('benchmark_sector', { length: 16 }),
    benchmarkMarket: varchar('benchmark_market', { length: 16 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_decision_row_id').on(table.rowId),
    index('gap_finder_decision_study_id').on(table.studyId),
    index('gap_finder_decision_company_id').on(table.companyId),
  ],
);
