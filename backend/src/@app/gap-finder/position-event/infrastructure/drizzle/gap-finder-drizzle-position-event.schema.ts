/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position-event.aurora.yaml
 */
import { gapFinderPositionTable } from '@app/gap-finder/position/infrastructure/drizzle/gap-finder-drizzle-position.schema';
import {
  bigint,
  index,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderPositionEventTable = pgTable(
  'gap_finder_position_event',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    positionId: uuid('position_id')
      .notNull()
      .references(() => gapFinderPositionTable.id),
    kind: varchar('kind').notNull(),
    eventDate: timestamp('event_date', { mode: 'string', withTimezone: true }).notNull(),
    price: numeric('price', { precision: 12, scale: 4 }).notNull(),
    quantity: numeric('quantity', { precision: 18, scale: 4 }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_position_event_row_id').on(table.rowId),
    index('gap_finder_position_event_position_id').on(table.positionId),
  ],
);
