/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { gapFinderStudyTable } from '@app/gap-finder/study/infrastructure/drizzle/gap-finder-drizzle-study.schema';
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

export const gapFinderStudyRunTable = pgTable(
  'gap_finder_study_run',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    ticker: varchar('ticker', { length: 16 }).notNull(),
    origin: varchar('origin').notNull(),
    note: text('note'),
    status: varchar('status').notNull().default('QUEUED'),
    currentStep: varchar('current_step'),
    studyId: uuid('study_id').references(() => gapFinderStudyTable.id),
    error: text('error'),
    startedAt: timestamp('started_at', { mode: 'string', withTimezone: true }).notNull(),
    finishedAt: timestamp('finished_at', { mode: 'string', withTimezone: true }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_study_run_row_id').on(table.rowId),
    index('gap_finder_study_run_ticker').on(table.ticker),
    index('gap_finder_study_run_status').on(table.status),
    index('gap_finder_study_run_study_id').on(table.studyId),
  ],
);
