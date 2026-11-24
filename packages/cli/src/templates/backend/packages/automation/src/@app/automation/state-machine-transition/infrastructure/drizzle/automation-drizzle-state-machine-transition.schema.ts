/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { automationStateMachineMachineTable } from '@app/automation/state-machine-machine/infrastructure/drizzle/automation-drizzle-state-machine-machine.schema.js';
import { automationStateMachineStateTable } from '@app/automation/state-machine-state/infrastructure/drizzle/automation-drizzle-state-machine-state.schema.js';
import { bigint, boolean, pgTable, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

export const automationStateMachineTransitionTable = pgTable(
  'automation_state_machine_transition',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    machineId: uuid('machine_id')
      .notNull()
      .references(() => automationStateMachineMachineTable.id),
    fromStateId: uuid('from_state_id')
      .notNull()
      .references(() => automationStateMachineStateTable.id),
    toStateId: uuid('to_state_id')
      .notNull()
      .references(() => automationStateMachineStateTable.id),
    isAutomatic: boolean('is_automatic').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('automation_state_machine_transition_row_id').on(table.rowId),
    uniqueIndex('automation_state_machine_transition_edge').on(
      table.fromStateId,
      table.toStateId,
      table.isAutomatic,
    ),
  ],
);
