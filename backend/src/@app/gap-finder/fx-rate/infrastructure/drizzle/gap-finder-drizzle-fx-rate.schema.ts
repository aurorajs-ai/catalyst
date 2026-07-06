/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import {
  bigint,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderFxRateTable = pgTable(
  'gap_finder_fx_rate',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    baseCurrency: varchar('base_currency', { length: 8 }).notNull(),
    quoteCurrency: varchar('quote_currency', { length: 8 }).notNull(),
    rateDate: timestamp('rate_date', { mode: 'string', withTimezone: true }).notNull(),
    rate: numeric('rate', { precision: 18, scale: 8 }).notNull(),
    source: varchar('source', { length: 64 }),
    ingestedAt: timestamp('ingested_at', { mode: 'string', withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_fx_rate_row_id').on(table.rowId),
    uniqueIndex('gf_fx_rate_base_quote_date').on(
      table.baseCurrency,
      table.quoteCurrency,
      table.rateDate,
    ),
  ],
);
