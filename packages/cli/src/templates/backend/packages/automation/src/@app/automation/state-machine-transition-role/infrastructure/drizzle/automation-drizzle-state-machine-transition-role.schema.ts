/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core';

export const automationStateMachineTransitionRoleTable = pgTable(
  'automation_state_machine_transition_role',
  {
    stateMachineTransitionId: uuid('state_machine_transition_id').notNull(),
    roleId: uuid('role_id').notNull(),
  },
  (table) => [primaryKey({ columns: [table.stateMachineTransitionId, table.roleId] })],
);
