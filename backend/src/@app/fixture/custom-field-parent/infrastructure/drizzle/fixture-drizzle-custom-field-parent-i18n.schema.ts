/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */

import { bigint, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

/**
 * i18n `table`-strategy companion table for FixtureCustomFieldParent
 * (i18nStrategy: table). One row per (parent, language) pair — see
 * design.md D1 of the add-i18n-table-codegen change. `customFieldParentId`/`langId`
 * are soft references (no FK constraint): a DB-level ON DELETE CASCADE never
 * fires on a logical delete, so the parent-delete cascade is handled by the
 * handler (application-level), not by a DB constraint.
 */
export const fixtureCustomFieldParentI18nTable = pgTable(
  'fixture_custom_field_parent_i18n',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(),
    customFieldParentId: uuid('custom_field_parent_id').notNull(),
    langId: uuid('lang_id').notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('fixture_custom_field_parent_i18n_custom_field_parent_id_lang_id').on(
      table.customFieldParentId,
      table.langId,
    ),
  ],
);
