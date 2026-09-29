/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { toolsStateMachineMachineTable } from '@app/tools/state-machine-machine/infrastructure/drizzle/tools-drizzle-state-machine-machine.schema.js';
import { toolsStateMachineStateTable } from '@app/tools/state-machine-state/infrastructure/drizzle/tools-drizzle-state-machine-state.schema.js';
import { bigint, boolean, index, pgTable, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

export const toolsStateMachineHistoryTable = pgTable(
  'tools_state_machine_history',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    machineId: uuid('machine_id')
      .notNull()
      .references(() => toolsStateMachineMachineTable.id),
    itemId: uuid('item_id').notNull(),
    fromStateId: uuid('from_state_id').references(() => toolsStateMachineStateTable.id),
    toStateId: uuid('to_state_id')
      .notNull()
      .references(() => toolsStateMachineStateTable.id),
    accountId: uuid('account_id'),
    isAutomatic: boolean('is_automatic').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_state_machine_history_row_id').on(table.rowId),
    index('tools_state_machine_history_machine_id').on(table.machineId),
    index('tools_state_machine_history_item_id').on(table.itemId),
  ],
);
