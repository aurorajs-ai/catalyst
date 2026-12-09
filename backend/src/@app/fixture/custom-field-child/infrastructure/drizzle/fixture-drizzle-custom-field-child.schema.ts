/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { fixtureCustomFieldParentTable } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent.schema.js';
import { bigint, index, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const fixtureCustomFieldChildTable = pgTable(
  'fixture_custom_field_child',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    parentId: uuid('parent_id')
      .notNull()
      .references(() => fixtureCustomFieldParentTable.id),
    code: varchar('code', { length: 64 }).notNull(),
    name: varchar('name', { length: 128 }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('fixture_custom_field_child_row_id').on(table.rowId),
    index('fixture_custom_field_child_parent_id').on(table.parentId),
    uniqueIndex('fixture_custom_field_child_code').on(table.code),
    index('fixture_custom_field_child_name').on(table.name),
  ],
);
