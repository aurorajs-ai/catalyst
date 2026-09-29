/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import { defineRelations } from 'drizzle-orm';

import { toolsCustomFieldDefinitionTable } from '@app/tools/custom-field-definition/index.js';
import { toolsCustomFieldEntityTable } from '@app/tools/custom-field-entity/index.js';
import { toolsCustomFieldGroupTable } from '@app/tools/custom-field-group/index.js';
import { toolsCustomFieldOptionTable } from '@app/tools/custom-field-option/index.js';
import { toolsKeyValueTable } from '@app/tools/key-value/index.js';
import { toolsMigrationTable } from '@app/tools/migration/index.js';
import { toolsProcedureTable } from '@app/tools/procedure/index.js';
import { toolsStateMachineCategoryTable } from '@app/tools/state-machine-category/index.js';
import { toolsStateMachineHistoryTable } from '@app/tools/state-machine-history/index.js';
import { toolsStateMachineMachineTable } from '@app/tools/state-machine-machine/index.js';
import { toolsStateMachineStateTable } from '@app/tools/state-machine-state/index.js';
import { toolsStateMachineTransitionRoleTable } from '@app/tools/state-machine-transition-role/index.js';
import { toolsStateMachineTransitionTable } from '@app/tools/state-machine-transition/index.js';

export const toolsSchema = {
  toolsKeyValue: toolsKeyValueTable,
  toolsMigration: toolsMigrationTable,
  toolsProcedure: toolsProcedureTable,
  toolsCustomFieldGroup: toolsCustomFieldGroupTable,
  toolsCustomFieldDefinition: toolsCustomFieldDefinitionTable,
  toolsCustomFieldOption: toolsCustomFieldOptionTable,
  toolsCustomFieldEntity: toolsCustomFieldEntityTable,
  toolsStateMachineMachine: toolsStateMachineMachineTable,
  toolsStateMachineCategory: toolsStateMachineCategoryTable,
  toolsStateMachineState: toolsStateMachineStateTable,
  toolsStateMachineTransition: toolsStateMachineTransitionTable,
  toolsStateMachineTransitionRole: toolsStateMachineTransitionRoleTable,
  toolsStateMachineHistory: toolsStateMachineHistoryTable,
};

export const toolsRelations = defineRelations(toolsSchema, (r) => ({
  toolsKeyValue: {},
  toolsMigration: {},
  toolsProcedure: {},
  toolsCustomFieldGroup: {},
  toolsCustomFieldDefinition: {
    group: r.one.toolsCustomFieldGroup({
      from: r.toolsCustomFieldDefinition.groupId,
      to: r.toolsCustomFieldGroup.id,
    }),
  },
  toolsCustomFieldOption: {
    definition: r.one.toolsCustomFieldDefinition({
      from: r.toolsCustomFieldOption.definitionId,
      to: r.toolsCustomFieldDefinition.id,
    }),
  },
  toolsCustomFieldEntity: {},
  toolsStateMachineMachine: {},
  toolsStateMachineCategory: {
    machine: r.one.toolsStateMachineMachine({
      from: r.toolsStateMachineCategory.machineId,
      to: r.toolsStateMachineMachine.id,
    }),
  },
  toolsStateMachineState: {
    machine: r.one.toolsStateMachineMachine({
      from: r.toolsStateMachineState.machineId,
      to: r.toolsStateMachineMachine.id,
    }),
    category: r.one.toolsStateMachineCategory({
      from: r.toolsStateMachineState.categoryId,
      to: r.toolsStateMachineCategory.id,
    }),
  },
  toolsStateMachineTransition: {
    machine: r.one.toolsStateMachineMachine({
      from: r.toolsStateMachineTransition.machineId,
      to: r.toolsStateMachineMachine.id,
    }),
    fromState: r.one.toolsStateMachineState({
      from: r.toolsStateMachineTransition.fromStateId,
      to: r.toolsStateMachineState.id,
    }),
    toState: r.one.toolsStateMachineState({
      from: r.toolsStateMachineTransition.toStateId,
      to: r.toolsStateMachineState.id,
    }),
  },
  toolsStateMachineTransitionRole: {
    stateMachineTransition: r.one.toolsStateMachineTransition({
      from: r.toolsStateMachineTransitionRole.stateMachineTransitionId,
      to: r.toolsStateMachineTransition.id,
    }),
  },
  toolsStateMachineHistory: {
    machine: r.one.toolsStateMachineMachine({
      from: r.toolsStateMachineHistory.machineId,
      to: r.toolsStateMachineMachine.id,
    }),
    fromState: r.one.toolsStateMachineState({
      from: r.toolsStateMachineHistory.fromStateId,
      to: r.toolsStateMachineState.id,
    }),
    toState: r.one.toolsStateMachineState({
      from: r.toolsStateMachineHistory.toStateId,
      to: r.toolsStateMachineState.id,
    }),
  },
}));
