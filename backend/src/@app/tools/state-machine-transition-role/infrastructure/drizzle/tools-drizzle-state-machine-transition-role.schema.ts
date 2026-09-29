/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const toolsStateMachineTransitionRoleTable = pgTable(
  'tools_state_machine_transition_role',
  {
    stateMachineTransitionId: uuid('state_machine_transition_id').notNull(),
    roleId: uuid('role_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.stateMachineTransitionId, table.roleId] })],
);
