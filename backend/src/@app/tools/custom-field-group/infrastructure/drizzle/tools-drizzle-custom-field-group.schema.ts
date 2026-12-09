/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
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

export const toolsCustomFieldGroupTable = pgTable(
  'tools_custom_field_group',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    sort: smallint('sort'),
    icon: varchar('icon', { length: 2046 }),
    isTab: boolean('is_tab').notNull().default(false),
    headerClasses: varchar('header_classes', { length: 510 }),
    entityTypes: varchar('entity_types', { length: 255 }).array(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
    labelI18n: jsonb('label_i18n'),
    labelI18nSearchText: text('label_i18n_search_text'),
    translatedLocales: varchar('translated_locales', { length: 10 }).array(),
  },
  (table) => [
    uniqueIndex('tools_custom_field_group_row_id').on(table.rowId),
    uniqueIndex('tools_custom_field_group_code').on(table.code),
    index('tools_custom_field_group_entity_types').using('GIN', table.entityTypes),
  ],
);
