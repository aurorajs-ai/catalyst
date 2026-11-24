/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import { automationRulesEngineEntityTable } from '@app/automation/rules-engine-entity/infrastructure/drizzle/automation-drizzle-rules-engine-entity.schema.js';
import { bigint, jsonb, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const automationRulesEngineActionTypeTable = pgTable(
  'automation_rules_engine_action_type',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    entityId: uuid('entity_id')
      .notNull()
      .references(() => automationRulesEngineEntityTable.id),
    code: varchar('code', { length: 64 }).notNull(),
    label: varchar('label', { length: 128 }).notNull(),
    parameters: jsonb('parameters'),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_rules_engine_action_type_row_id').on(table.rowId),
    uniqueIndex('automation_rules_engine_action_type_entity_id_code').on(
      table.entityId,
      table.code,
    ),
  ],
);
