/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { gapFinderCompanyTable } from '@app/gap-finder/company/infrastructure/drizzle/gap-finder-drizzle-company.schema';
import { gapFinderDecisionTable } from '@app/gap-finder/decision/infrastructure/drizzle/gap-finder-drizzle-decision.schema';
import {
  bigint,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderWatchlistItemTable = pgTable(
  'gap_finder_watchlist_item',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    companyId: uuid('company_id')
      .notNull()
      .references(() => gapFinderCompanyTable.id),
    decisionId: uuid('decision_id')
      .notNull()
      .references(() => gapFinderDecisionTable.id),
    status: varchar('status').notNull().default('WAITING'),
    nextEarnings: timestamp('next_earnings', { mode: 'string', withTimezone: true }),
    notes: text('notes'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_watchlist_item_row_id').on(table.rowId),
    index('gap_finder_watchlist_item_company_id').on(table.companyId),
    index('gap_finder_watchlist_item_decision_id').on(table.decisionId),
    index('gap_finder_watchlist_item_status').on(table.status),
  ],
);
