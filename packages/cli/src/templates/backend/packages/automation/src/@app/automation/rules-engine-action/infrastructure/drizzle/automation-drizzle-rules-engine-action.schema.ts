/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action.module.yaml
 */
import { automationRulesEngineActionTypeTable } from '@app/automation/rules-engine-action-type/infrastructure/drizzle/automation-drizzle-rules-engine-action-type.schema.js';
import { automationRulesEngineRuleTable } from '@app/automation/rules-engine-rule/infrastructure/drizzle/automation-drizzle-rules-engine-rule.schema.js';
import {
  bigint,
  index,
  jsonb,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const automationRulesEngineActionTable = pgTable(
  'automation_rules_engine_action',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    ruleId: uuid('rule_id')
      .notNull()
      .references(() => automationRulesEngineRuleTable.id),
    actionTypeId: uuid('action_type_id')
      .notNull()
      .references(() => automationRulesEngineActionTypeTable.id),
    parameters: jsonb('parameters'),
    sort: smallint('sort').notNull().default(0),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_rules_engine_action_row_id').on(table.rowId),
    index('automation_rules_engine_action_rule_id').on(table.ruleId),
  ],
);
