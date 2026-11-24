/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-state.module.yaml
 */
import { automationStateMachineCategoryTable } from '@app/automation/state-machine-category/infrastructure/drizzle/automation-drizzle-state-machine-category.schema.js';
import { automationStateMachineMachineTable } from '@app/automation/state-machine-machine/infrastructure/drizzle/automation-drizzle-state-machine-machine.schema.js';
import {
  bigint,
  boolean,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const automationStateMachineStateTable = pgTable(
  'automation_state_machine_state',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    machineId: uuid('machine_id')
      .notNull()
      .references(() => automationStateMachineMachineTable.id),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => automationStateMachineCategoryTable.id),
    code: varchar('code', { length: 64 }).notNull(),
    color: varchar('color', { length: 8 }),
    isInitial: boolean('is_initial').notNull().default(false),
    isMinimum: boolean('is_minimum').notNull().default(false),
    sort: smallint('sort'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
    nameI18n: jsonb('name_i18n'),
    nameI18nSearchText: text('name_i18n_search_text'),
    translatedLocales: varchar('translated_locales', { length: 10 }).array(),
  },
  (table) => [
    uniqueIndex('automation_state_machine_state_row_id').on(table.rowId),
    uniqueIndex('automation_state_machine_state_machine_id_code').on(table.machineId, table.code),
  ],
);
