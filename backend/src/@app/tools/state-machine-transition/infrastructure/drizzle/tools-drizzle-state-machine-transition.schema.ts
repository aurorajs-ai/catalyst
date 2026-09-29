/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { toolsStateMachineMachineTable } from '@app/tools/state-machine-machine/infrastructure/drizzle/tools-drizzle-state-machine-machine.schema.js';
import { toolsStateMachineStateTable } from '@app/tools/state-machine-state/infrastructure/drizzle/tools-drizzle-state-machine-state.schema.js';
import { bigint, boolean, pgTable, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

export const toolsStateMachineTransitionTable = pgTable(
  'tools_state_machine_transition',
  {
    id: uuid('id').primaryKey(),
    rowId: bigint('row_id', { mode: 'number' }).generatedByDefaultAsIdentity().notNull(),
    machineId: uuid('machine_id')
      .notNull()
      .references(() => toolsStateMachineMachineTable.id),
    fromStateId: uuid('from_state_id')
      .notNull()
      .references(() => toolsStateMachineStateTable.id),
    toStateId: uuid('to_state_id')
      .notNull()
      .references(() => toolsStateMachineStateTable.id),
    isAutomatic: boolean('is_automatic').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'string', withTimezone: true }),
    updatedAt: timestamp('updated_at', { mode: 'string', withTimezone: true }),
    deletedAt: timestamp('deleted_at', { mode: 'string', withTimezone: true }),
  },
  (table) => [
    uniqueIndex('tools_state_machine_transition_row_id').on(table.rowId),
    uniqueIndex('tools_state_machine_transition_edge').on(
      table.fromStateId,
      table.toStateId,
      table.isAutomatic,
    ),
  ],
);
