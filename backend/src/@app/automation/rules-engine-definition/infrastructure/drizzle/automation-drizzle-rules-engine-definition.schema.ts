/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-definition.module.yaml
 */
import { automationRulesEngineEntityTable } from '@app/automation/rules-engine-entity/infrastructure/drizzle/automation-drizzle-rules-engine-entity.schema.js';
import {
  bigint,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const automationRulesEngineDefinitionTable = pgTable(
  'automation_rules_engine_definition',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    entityId: uuid('entity_id')
      .notNull()
      .references(() => automationRulesEngineEntityTable.id),
    name: varchar('name', { length: 128 }).notNull(),
    description: text('description'),
    sort: smallint('sort').notNull().default(0),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_rules_engine_definition_row_id').on(table.rowId),
    index('automation_rules_engine_definition_entity_id').on(table.entityId),
  ],
);
