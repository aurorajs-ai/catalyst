/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-cell.module.yaml
 */
import { automationRulesEngineDefinitionColumnTable } from '@app/automation/rules-engine-definition-column/infrastructure/drizzle/automation-drizzle-rules-engine-definition-column.schema.js';
import { automationRulesEngineDefinitionRowTable } from '@app/automation/rules-engine-definition-row/infrastructure/drizzle/automation-drizzle-rules-engine-definition-row.schema.js';
import { bigint, jsonb, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const automationRulesEngineDefinitionCellTable = pgTable(
  'automation_rules_engine_definition_cell',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    definitionRowId: uuid('definition_row_id')
      .notNull()
      .references(() => automationRulesEngineDefinitionRowTable.id),
    columnId: uuid('column_id')
      .notNull()
      .references(() => automationRulesEngineDefinitionColumnTable.id),
    value: varchar('value', { length: 255 }),
    values: varchar('values', { length: 255 }).array(),
    parameters: jsonb('parameters'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_rules_engine_definition_cell_row_id').on(table.rowId),
    uniqueIndex('automation_rules_engine_definition_cell_row_column').on(
      table.definitionRowId,
      table.columnId,
    ),
  ],
);
