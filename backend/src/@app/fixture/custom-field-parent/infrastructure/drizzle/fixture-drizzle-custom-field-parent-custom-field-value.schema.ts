/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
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
import { fixtureCustomFieldParentTable } from './fixture-drizzle-custom-field-parent.schema.js';

/**
 * Custom-field value satellite table for FixtureCustomFieldParent (hasCustomFields: true).
 * One row per (parent, custom-field definition) pair — see design.md D2 of the
 * add-custom-fields change. `definitionId` is a soft reference (no FK
 * constraint): the target definition row is owned by a different, dynamic
 * (tenant-authored) aggregate.
 */
export const fixtureCustomFieldParentCustomFieldValueTable = pgTable(
  'fixture_custom_field_parent_custom_field_value',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(),
    customFieldParentId: uuid('custom_field_parent_id')
      .notNull()
      .references(() => fixtureCustomFieldParentTable.id, { onDelete: 'cascade' }),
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
    index('fixture_custom_field_parent_custom_field_value_custo_bafe2d4a38').on(
      table.customFieldParentId,
    ),
    index('fixture_custom_field_parent_custom_field_value_definition_id').on(table.definitionId),
    index('fixture_custom_field_parent_custom_field_value_value_option_id').on(table.valueOptionId),
    index('fixture_custom_field_parent_custom_field_value_value_option_ids').on(
      table.valueOptionIds,
    ),
    uniqueIndex('fixture_custom_field_parent_custom_field_value_custo_a39e4ce0be').on(
      table.customFieldParentId,
      table.definitionId,
    ),
  ],
);
