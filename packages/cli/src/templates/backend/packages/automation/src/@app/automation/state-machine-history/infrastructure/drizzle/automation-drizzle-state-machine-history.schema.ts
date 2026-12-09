/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { automationStateMachineMachineTable } from '@app/automation/state-machine-machine/infrastructure/drizzle/automation-drizzle-state-machine-machine.schema.js';
import { automationStateMachineStateTable } from '@app/automation/state-machine-state/infrastructure/drizzle/automation-drizzle-state-machine-state.schema.js';
import { bigint, boolean, index, pgTable, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

export const automationStateMachineHistoryTable = pgTable(
  'automation_state_machine_history',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    machineId: uuid('machine_id')
      .notNull()
      .references(() => automationStateMachineMachineTable.id),
    itemId: uuid('item_id').notNull(),
    fromStateId: uuid('from_state_id').references(() => automationStateMachineStateTable.id),
    toStateId: uuid('to_state_id')
      .notNull()
      .references(() => automationStateMachineStateTable.id),
    accountId: uuid('account_id'),
    isAutomatic: boolean('is_automatic').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_state_machine_history_row_id').on(table.rowId),
    index('automation_state_machine_history_machine_id').on(table.machineId),
    index('automation_state_machine_history_item_id').on(table.itemId),
  ],
);
