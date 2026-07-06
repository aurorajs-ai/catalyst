/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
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

export const gapFinderAiPriceTable = pgTable(
  'gap_finder_ai_price',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    provider: varchar('provider', { length: 64 }).notNull(),
    model: varchar('model', { length: 128 }).notNull(),
    inputPerMtok: numeric('input_per_mtok', { precision: 12, scale: 4 }),
    outputPerMtok: numeric('output_per_mtok', { precision: 12, scale: 4 }),
    cachedPerMtok: numeric('cached_per_mtok', { precision: 12, scale: 4 }),
    validFrom: timestamp('valid_from', { mode: 'string', withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_ai_price_row_id').on(table.rowId),
    uniqueIndex('gf_ai_price_provider_model_valid_from').on(
      table.provider,
      table.model,
      table.validFrom,
    ),
  ],
);
