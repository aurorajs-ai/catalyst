/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { automationRulesEngineEntityTable } from '@app/automation/rules-engine-entity/infrastructure/drizzle/automation-drizzle-rules-engine-entity.schema.js';
import {
  bigint,
  index,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const automationRulesEngineDecisionTable = pgTable(
  'automation_rules_engine_decision',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    entityId: uuid('entity_id')
      .notNull()
      .references(() => automationRulesEngineEntityTable.id),
    itemId: uuid('item_id').notNull(),
    accountId: uuid('account_id'),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    stoppedAtRuleId: uuid('stopped_at_rule_id'),
    facts: jsonb('facts').notNull(),
    rules: jsonb('rules').notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_rules_engine_decision_row_id').on(table.rowId),
    index('automation_rules_engine_decision_entity_id').on(table.entityId),
    index('automation_rules_engine_decision_item_id').on(table.itemId),
  ],
);
