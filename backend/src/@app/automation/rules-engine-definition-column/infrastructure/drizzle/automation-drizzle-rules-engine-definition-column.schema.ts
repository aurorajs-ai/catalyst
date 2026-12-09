/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-column.module.yaml
 */
import { automationRulesEngineActionTypeTable } from '@app/automation/rules-engine-action-type/infrastructure/drizzle/automation-drizzle-rules-engine-action-type.schema.js';
import { automationRulesEngineDefinitionTable } from '@app/automation/rules-engine-definition/infrastructure/drizzle/automation-drizzle-rules-engine-definition.schema.js';
import { automationRulesEngineFieldTable } from '@app/automation/rules-engine-field/infrastructure/drizzle/automation-drizzle-rules-engine-field.schema.js';
import { automationRulesEngineOperatorTable } from '@app/automation/rules-engine-operator/infrastructure/drizzle/automation-drizzle-rules-engine-operator.schema.js';
import {
  bigint,
  index,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const automationRulesEngineDefinitionColumnTable = pgTable(
  'automation_rules_engine_definition_column',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    definitionId: uuid('definition_id')
      .notNull()
      .references(() => automationRulesEngineDefinitionTable.id),
    kind: varchar('kind').notNull(),
    sort: smallint('sort').notNull().default(0),
    fieldId: uuid('field_id').references(() => automationRulesEngineFieldTable.id),
    operatorId: uuid('operator_id').references(() => automationRulesEngineOperatorTable.id),
    actionTypeId: uuid('action_type_id').references(() => automationRulesEngineActionTypeTable.id),
    allowedValues: varchar('allowed_values', { length: 255 }).array(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_rules_engine_definition_column_row_id').on(table.rowId),
    index('automation_rules_engine_definition_column_definition_id').on(table.definitionId),
  ],
);
