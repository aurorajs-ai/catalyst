/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import {
  bigint,
  boolean,
  char,
  index,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const commonLangTable = pgTable(
  'common_lang',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    image: varchar('image', { length: 1022 }),
    iso6392: char('iso_6392', { length: 2 }).notNull(),
    iso6393: char('iso_6393', { length: 3 }).notNull(),
    ietf: char('ietf', { length: 5 }).notNull(),
    externalId: varchar('external_id', { length: 64 }),
    dir: varchar('dir').notNull(),
    sort: smallint('sort'),
    isActive: boolean('is_active').notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('common_lang_row_id').on(table.rowId),
    index('common_lang_iso_6392').on(table.iso6392),
    index('common_lang_iso_6393').on(table.iso6393),
    index('common_lang_ietf').on(table.ietf),
    index('common_lang_external_id').on(table.externalId),
  ],
);
