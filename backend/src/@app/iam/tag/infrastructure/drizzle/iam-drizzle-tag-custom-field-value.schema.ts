/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 *
 * MANUALLY RECONCILED (add-custom-fields, task 5.2) — the generator emitted `createdAt`/
 * `updatedAt` as `bigint(..., { mode: 'number' })`, but `DrizzleCatalystRepository.stampTimestamps`
 * (core-back) unconditionally writes `new Date().toISOString()` into these columns on every
 * create/upsert. A bigint column cannot hold an ISO string. Switched to `timestamp(..., { mode:
 * 'string', withTimezone: true })` to match every other generated table in this codebase (see
 * `iam-drizzle-tag.schema.ts`). Flag for the CLI template — this is a generator bug, not a
 * customization; re-apply if a future regen reintroduces the bigint columns.
 */
import {
  bigint,
  boolean,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { iamTagTable } from './iam-drizzle-tag.schema';

/**
 * Custom-field value satellite table for IamTag (hasCustomFields: true).
 * One row per (parent, custom-field definition) pair — see design.md D2 of the
 * add-custom-fields change. `definitionId` is a soft reference (no FK
 * constraint): the target definition row is owned by a different, dynamic
 * (tenant-authored) aggregate.
 */
export const iamTagCustomFieldValueTable = pgTable(
  'iam_tag_custom_field_value',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).notNull().generatedByDefaultAsIdentity(),
    tagId: uuid('tag_id')
      .notNull()
      .references(() => iamTagTable.id),
    definitionId: uuid('definition_id').notNull(),
    valueText: text('value_text'),
    valueNumber: numeric('value_number'),
    valueDate: timestamp('value_date', { mode: 'string', withTimezone: true }),
    valueBoolean: boolean('value_boolean'),
    valueOptionId: uuid('value_option_id'),
    valueOptionIds: uuid('value_option_ids').array(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    index('iam_tag_custom_field_value_tag_id').on(table.tagId),
    index('iam_tag_custom_field_value_definition_id').on(table.definitionId),
    index('iam_tag_custom_field_value_value_option_id').on(table.valueOptionId),
    index('iam_tag_custom_field_value_value_option_ids').on(table.valueOptionIds),
    uniqueIndex('iam_tag_custom_field_value_tag_id_definition_id').on(
      table.tagId,
      table.definitionId,
    ),
  ],
);
