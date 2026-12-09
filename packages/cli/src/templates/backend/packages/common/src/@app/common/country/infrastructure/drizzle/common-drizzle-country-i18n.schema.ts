/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */

import { bigint, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

/**
 * i18n `table`-strategy companion table for CommonCountry
 * (i18nStrategy: table). One row per (parent, language) pair — see
 * design.md D1 of the add-i18n-table-codegen change. `countryId`/`langId`
 * are soft references (no FK constraint): a DB-level ON DELETE CASCADE never
 * fires on a logical delete, so the parent-delete cascade is handled by the
 * handler (application-level), not by a DB constraint.
 */
export const commonCountryI18nTable = pgTable(
  'common_country_i18n',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(),
    countryId: uuid('country_id').notNull(),
    langId: uuid('lang_id').notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    slug: varchar('slug', { length: 128 }).notNull(),
    administrativeAreaLevel1: varchar('administrative_area_level_1', { length: 64 }),
    administrativeAreaLevel2: varchar('administrative_area_level_2', { length: 64 }),
    administrativeAreaLevel3: varchar('administrative_area_level_3', { length: 64 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('common_country_i18n_country_id_lang_id').on(table.countryId, table.langId),
  ],
);
