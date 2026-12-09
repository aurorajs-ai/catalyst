/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-condition.module.yaml
 */
import { automationRulesEngineFieldTable } from '@app/automation/rules-engine-field/infrastructure/drizzle/automation-drizzle-rules-engine-field.schema.js';
import { automationRulesEngineOperatorTable } from '@app/automation/rules-engine-operator/infrastructure/drizzle/automation-drizzle-rules-engine-operator.schema.js';
import { automationRulesEngineRuleTable } from '@app/automation/rules-engine-rule/infrastructure/drizzle/automation-drizzle-rules-engine-rule.schema.js';
import { bigint, index, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const automationRulesEngineConditionTable = pgTable(
  'automation_rules_engine_condition',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    ruleId: uuid('rule_id')
      .notNull()
      .references(() => automationRulesEngineRuleTable.id),
    fieldId: uuid('field_id')
      .notNull()
      .references(() => automationRulesEngineFieldTable.id),
    operatorId: uuid('operator_id')
      .notNull()
      .references(() => automationRulesEngineOperatorTable.id),
    value: varchar('value', { length: 255 }),
    values: varchar('values', { length: 255 }).array(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_rules_engine_condition_row_id').on(table.rowId),
    index('automation_rules_engine_condition_rule_id').on(table.ruleId),
  ],
);
