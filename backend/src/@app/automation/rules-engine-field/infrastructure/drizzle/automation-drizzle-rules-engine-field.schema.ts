/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-field.module.yaml
 */
import { automationRulesEngineEntityTable } from '@app/automation/rules-engine-entity/infrastructure/drizzle/automation-drizzle-rules-engine-entity.schema.js';
import {
  bigint,
  boolean,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const automationRulesEngineFieldTable = pgTable(
  'automation_rules_engine_field',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    entityId: uuid('entity_id')
      .notNull()
      .references(() => automationRulesEngineEntityTable.id),
    code: varchar('code', { length: 128 }).notNull(),
    label: varchar('label', { length: 128 }).notNull(),
    valueType: varchar('value_type').notNull().default('TEXT'),
    isLine: boolean('is_line').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_rules_engine_field_row_id').on(table.rowId),
    uniqueIndex('automation_rules_engine_field_entity_id_code').on(table.entityId, table.code),
  ],
);
