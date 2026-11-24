/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { bigint, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const automationRulesEngineOperatorTable = pgTable(
  'automation_rules_engine_operator',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    label: varchar('label', { length: 128 }).notNull(),
    valueKind: varchar('value_kind').notNull().default('SINGLE'),
    valueTypes: varchar('value_types')
      .array()
      .notNull()
      .default(['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE']),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_rules_engine_operator_row_id').on(table.rowId),
    uniqueIndex('automation_rules_engine_operator_code').on(table.code),
  ],
);
