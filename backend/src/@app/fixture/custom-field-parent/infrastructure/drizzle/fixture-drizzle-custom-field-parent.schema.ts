/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { bigint, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const fixtureCustomFieldParentTable = pgTable(
  'fixture_custom_field_parent',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
    translatedLocales: varchar('translated_locales', { length: 10 }).array(),
  },
  (table) => [
    uniqueIndex('fixture_custom_field_parent_row_id').on(table.rowId),
    uniqueIndex('fixture_custom_field_parent_code').on(table.code),
  ],
);
