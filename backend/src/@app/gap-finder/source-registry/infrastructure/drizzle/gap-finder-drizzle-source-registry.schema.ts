/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderSourceRegistryTable = pgTable(
  'gap_finder_source_registry',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    code: varchar('code', { length: 64 }).notNull(),
    capabilities: jsonb('capabilities').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    lastHealthcheck: timestamp('last_healthcheck', { mode: 'string', withTimezone: true }),
    lastLatencyMs: integer('last_latency_ms'),
    health: varchar('health').notNull().default('UNKNOWN'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_source_registry_row_id').on(table.rowId),
    uniqueIndex('gap_finder_source_registry_code').on(table.code),
    index('gap_finder_source_registry_health').on(table.health),
  ],
);
