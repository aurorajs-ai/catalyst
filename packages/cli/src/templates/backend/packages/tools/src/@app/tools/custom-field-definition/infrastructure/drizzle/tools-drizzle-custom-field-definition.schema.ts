/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import {
  bigint,
  boolean,
  index,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsCustomFieldDefinitionTable = pgTable(
  'tools_custom_field_definition',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    key: varchar('key', { length: 64 }).notNull(),
    groupId: uuid('group_id').notNull(),
    type: varchar('type').notNull(),
    scale: smallint('scale'),
    required: boolean('required').notNull().default(false),
    searchable: boolean('searchable').notNull().default(false),
    filterable: boolean('filterable').notNull().default(false),
    sort: smallint('sort'),
    classes: varchar('classes', { length: 510 }),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
    labelI18n: jsonb('label_i18n'),
    labelI18nSearchText: text('label_i18n_search_text'),
    translatedLocales: varchar('translated_locales', { length: 10 }).array(),
  },
  (table) => [
    uniqueIndex('tools_custom_field_definition_row_id').on(table.rowId),
    uniqueIndex('tools_custom_field_definition_key').on(table.key),
    index('tools_custom_field_definition_group_id').on(table.groupId),
  ],
);
