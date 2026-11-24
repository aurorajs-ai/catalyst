/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-rule.module.yaml
 */
import { automationRulesEngineDefinitionRowTable } from '@app/automation/rules-engine-definition-row/infrastructure/drizzle/automation-drizzle-rules-engine-definition-row.schema.js';
import { automationRulesEngineDefinitionTable } from '@app/automation/rules-engine-definition/infrastructure/drizzle/automation-drizzle-rules-engine-definition.schema.js';
import { automationRulesEngineEntityTable } from '@app/automation/rules-engine-entity/infrastructure/drizzle/automation-drizzle-rules-engine-entity.schema.js';
import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const automationRulesEngineRuleTable = pgTable(
  'automation_rules_engine_rule',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    entityId: uuid('entity_id')
      .notNull()
      .references(() => automationRulesEngineEntityTable.id),
    definitionId: uuid('definition_id')
      .notNull()
      .references(() => automationRulesEngineDefinitionTable.id),
    definitionRowId: uuid('definition_row_id')
      .notNull()
      .references(() => automationRulesEngineDefinitionRowTable.id),
    name: varchar('name', { length: 128 }).notNull(),
    priority: integer('priority').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    isStopsEvaluation: boolean('is_stops_evaluation').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_rules_engine_rule_row_id').on(table.rowId),
    index('automation_rules_engine_rule_entity_id').on(table.entityId),
    index('automation_rules_engine_rule_definition_id').on(table.definitionId),
    uniqueIndex('automation_rules_engine_rule_definition_row_id').on(table.definitionRowId),
  ],
);
