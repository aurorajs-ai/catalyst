/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-option.module.yaml
 */
import {
  bigint,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const toolsCustomFieldOptionTable = pgTable(
  'tools_custom_field_option',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    definitionId: uuid('definition_id').notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
    labelI18n: jsonb('label_i18n'),
    labelI18nSearchText: text('label_i18n_search_text'),
    translatedLocales: varchar('translated_locales', { length: 10 }).array(),
  },
  (table) => [
    uniqueIndex('tools_custom_field_option_row_id').on(table.rowId),
    uniqueIndex('tools_custom_field_option_definition_id_code').on(table.definitionId, table.code),
  ],
);
