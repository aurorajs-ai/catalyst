/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { bigint, pgTable, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

export const automationStateMachineMachineTable = pgTable(
  'automation_state_machine_machine',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    entityType: varchar('entity_type', { length: 128 }).notNull(),
    field: varchar('field', { length: 128 }).notNull(),
    label: varchar('label', { length: 128 }).notNull(),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_state_machine_machine_row_id').on(table.rowId),
    uniqueIndex('automation_state_machine_machine_entity_type_field').on(
      table.entityType,
      table.field,
    ),
  ],
);
