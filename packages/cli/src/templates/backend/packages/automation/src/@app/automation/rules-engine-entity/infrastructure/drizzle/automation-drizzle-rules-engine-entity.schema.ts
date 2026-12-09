/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { bigint, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const automationRulesEngineEntityTable = pgTable(
  'automation_rules_engine_entity',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    entityType: varchar('entity_type', { length: 128 }).notNull(),
    label: varchar('label', { length: 128 }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_rules_engine_entity_row_id').on(table.rowId),
    uniqueIndex('automation_rules_engine_entity_entity_type').on(table.entityType),
  ],
);
