/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import {
  bigint,
  boolean,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderInvestmentIdeaTable = pgTable(
  'gap_finder_investment_idea',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    ticker: varchar('ticker', { length: 16 }).notNull(),
    source: varchar('source', { length: 64 }).notNull(),
    investor: varchar('investor', { length: 128 }),
    action: varchar('action').notNull(),
    capturedAt: timestamp('captured_at', { mode: 'string', withTimezone: true }).notNull(),
    raw: jsonb('raw'),
    isStudied: boolean('is_studied').notNull().default(false),
    discardCategory: varchar('discard_category'),
    discardComment: text('discard_comment'),
    discardedAt: timestamp('discarded_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_investment_idea_row_id').on(table.rowId),
    index('gap_finder_investment_idea_ticker').on(table.ticker),
    index('gap_finder_investment_idea_source').on(table.source),
    index('gap_finder_investment_idea_is_studied').on(table.isStudied),
  ],
);
