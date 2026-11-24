/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */

import {
  bigint,
  boolean,
  date,
  index,
  numeric,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { fixtureCustomFieldChildTable } from './fixture-drizzle-custom-field-child.schema.js';

/**
 * Custom-field value satellite table for FixtureCustomFieldChild (hasCustomFields: true).
 * One row per (parent, custom-field definition) pair — see design.md D2 of the
 * add-custom-fields change. `definitionId` is a soft reference (no FK
 * constraint): the target definition row is owned by a different, dynamic
 * (tenant-authored) aggregate.
 */
export const fixtureCustomFieldChildCustomFieldValueTable = pgTable(
  'fixture_custom_field_child_custom_field_value',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(),
    customFieldChildId: uuid('custom_field_child_id')
      .notNull()
      .references(() => fixtureCustomFieldChildTable.id, { onDelete: 'cascade' }),
    definitionId: uuid('definition_id').notNull(),
    valueText: text('value_text'),
    valueNumber: numeric('value_number'),
    valueDate: date('value_date', { mode: 'string' }),
    valueBoolean: boolean('value_boolean'),
    valueOptionId: uuid('value_option_id'),
    valueOptionIds: uuid('value_option_ids').array(),
    valueEncrypted: text('value_encrypted'),
    createdAt: bigint('created_at', { mode: 'number' }),
    updatedAt: bigint('updated_at', { mode: 'number' }),
  },
  (table) => [
    index('fixture_custom_field_child_custom_field_value_custom_640883500c').on(
      table.customFieldChildId,
    ),
    index('fixture_custom_field_child_custom_field_value_definition_id').on(table.definitionId),
    index('fixture_custom_field_child_custom_field_value_value_option_id').on(table.valueOptionId),
    index('fixture_custom_field_child_custom_field_value_value_option_ids').on(
      table.valueOptionIds,
    ),
    uniqueIndex('fixture_custom_field_child_custom_field_value_custom_7f6105542f').on(
      table.customFieldChildId,
      table.definitionId,
    ),
  ],
);
