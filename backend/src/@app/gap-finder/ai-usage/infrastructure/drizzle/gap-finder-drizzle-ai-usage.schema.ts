/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { gapFinderStudyRunTable } from '@app/gap-finder/study-run/infrastructure/drizzle/gap-finder-drizzle-study-run.schema';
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

export const gapFinderAiUsageTable = pgTable(
  'gap_finder_ai_usage',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    calledAt: timestamp('called_at', { mode: 'string', withTimezone: true }).notNull(),
    provider: varchar('provider', { length: 64 }).notNull(),
    model: varchar('model', { length: 128 }).notNull(),
    task: varchar('task', { length: 64 }).notNull(),
    inputTokens: integer('input_tokens'),
    outputTokens: integer('output_tokens'),
    cachedTokens: integer('cached_tokens'),
    costUsd: numeric('cost_usd', { precision: 12, scale: 6 }),
    studyRunId: uuid('study_run_id').references(() => gapFinderStudyRunTable.id),
    promptVersion: varchar('prompt_version', { length: 64 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_ai_usage_row_id').on(table.rowId),
    index('gap_finder_ai_usage_task').on(table.task),
    index('gap_finder_ai_usage_study_run_id').on(table.studyRunId),
  ],
);
