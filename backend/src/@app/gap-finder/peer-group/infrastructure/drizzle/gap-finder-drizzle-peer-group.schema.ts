/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { gapFinderCompanyTable } from '@app/gap-finder/company/infrastructure/drizzle/gap-finder-drizzle-company.schema';
import {
  bigint,
  boolean,
  index,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const gapFinderPeerGroupTable = pgTable(
  'gap_finder_peer_group',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(), // manually maintained: identity emitted by fix F1 (judgment-day add-gap-finder-bc); re-apply if regen drops it — CLI briefing pending
    companyId: uuid('company_id')
      .notNull()
      .references(() => gapFinderCompanyTable.id),
    peerCompanyId: uuid('peer_company_id')
      .notNull()
      .references(() => gapFinderCompanyTable.id),
    source: varchar('source').notNull().default('MANUAL'),
    isActive: boolean('is_active').notNull().default(true),
    curationReason: varchar('curation_reason', { length: 500 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('gap_finder_peer_group_row_id').on(table.rowId),
    index('gap_finder_peer_group_company_id').on(table.companyId),
    index('gap_finder_peer_group_peer_company_id').on(table.peerCompanyId),
  ],
);
