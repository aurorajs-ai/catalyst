/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition-row.module.yaml
 */
import { automationRulesEngineDefinitionTable } from '@app/automation/rules-engine-definition/infrastructure/drizzle/automation-drizzle-rules-engine-definition.schema.js';
import {
  bigint,
  boolean,
  index,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const automationRulesEngineDefinitionRowTable = pgTable(
  'automation_rules_engine_definition_row',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    definitionId: uuid('definition_id')
      .notNull()
      .references(() => automationRulesEngineDefinitionTable.id),
    sort: smallint('sort').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    isStopsEvaluation: boolean('is_stops_evaluation').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_rules_engine_definition_row_row_id').on(table.rowId),
    index('automation_rules_engine_definition_row_definition_id').on(table.definitionId),
  ],
);
