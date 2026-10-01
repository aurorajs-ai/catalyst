/**
 * @aurora-catalyst-generated
 * @source cliter/automation
 */
import { automationStateMachineCategoryTable } from '@app/automation/state-machine-category/index.js';
import { automationStateMachineHistoryTable } from '@app/automation/state-machine-history/index.js';
import { automationStateMachineMachineTable } from '@app/automation/state-machine-machine/index.js';
import { automationStateMachineStateTable } from '@app/automation/state-machine-state/index.js';
import { automationStateMachineTransitionRoleTable } from '@app/automation/state-machine-transition-role/index.js';
import { automationStateMachineTransitionTable } from '@app/automation/state-machine-transition/index.js';
import { defineRelations } from 'drizzle-orm';

export const automationSchema = {
  automationStateMachineMachine: automationStateMachineMachineTable,
  automationStateMachineCategory: automationStateMachineCategoryTable,
  automationStateMachineState: automationStateMachineStateTable,
  automationStateMachineTransition: automationStateMachineTransitionTable,
  automationStateMachineTransitionRole: automationStateMachineTransitionRoleTable,
  automationStateMachineHistory: automationStateMachineHistoryTable,
};

export const automationRelations = defineRelations(automationSchema, (r) => ({
  automationStateMachineMachine: {},
  automationStateMachineCategory: {
    machine: r.one.automationStateMachineMachine({
      from: r.automationStateMachineCategory.machineId,
      to: r.automationStateMachineMachine.id,
    }),
  },
  automationStateMachineState: {
    machine: r.one.automationStateMachineMachine({
      from: r.automationStateMachineState.machineId,
      to: r.automationStateMachineMachine.id,
    }),
    category: r.one.automationStateMachineCategory({
      from: r.automationStateMachineState.categoryId,
      to: r.automationStateMachineCategory.id,
    }),
  },
  automationStateMachineTransition: {
    machine: r.one.automationStateMachineMachine({
      from: r.automationStateMachineTransition.machineId,
      to: r.automationStateMachineMachine.id,
    }),
    fromState: r.one.automationStateMachineState({
      from: r.automationStateMachineTransition.fromStateId,
      to: r.automationStateMachineState.id,
    }),
    toState: r.one.automationStateMachineState({
      from: r.automationStateMachineTransition.toStateId,
      to: r.automationStateMachineState.id,
    }),
  },
  automationStateMachineTransitionRole: {
    stateMachineTransition: r.one.automationStateMachineTransition({
      from: r.automationStateMachineTransitionRole.stateMachineTransitionId,
      to: r.automationStateMachineTransition.id,
    }),
  },
  automationStateMachineHistory: {
    machine: r.one.automationStateMachineMachine({
      from: r.automationStateMachineHistory.machineId,
      to: r.automationStateMachineMachine.id,
    }),
    fromState: r.one.automationStateMachineState({
      from: r.automationStateMachineHistory.fromStateId,
      to: r.automationStateMachineState.id,
    }),
    toState: r.one.automationStateMachineState({
      from: r.automationStateMachineHistory.toStateId,
      to: r.automationStateMachineState.id,
    }),
  },
}));
