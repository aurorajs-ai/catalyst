/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { gapFinderCompanyTable } from '@app/gap-finder/company/infrastructure/drizzle/gap-finder-drizzle-company.schema';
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

export const gapFinderSpecialSituationTable = pgTable(
  'gap_finder_special_situation',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    companyId: uuid('company_id')
      .notNull()
      .references(() => gapFinderCompanyTable.id),
    type: varchar('type').notNull(),
    detectedDate: timestamp('detected_date', { mode: 'string', withTimezone: true }).notNull(),
    eventDate: timestamp('event_date', { mode: 'string', withTimezone: true }),
    sourceUrl: varchar('source_url', { length: 2046 }),
    summary: text('summary'),
    status: varchar('status', { length: 64 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_special_situation_row_id').on(table.rowId),
    index('gap_finder_special_situation_company_id').on(table.companyId),
  ],
);
