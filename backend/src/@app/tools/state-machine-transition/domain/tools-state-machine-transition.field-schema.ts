/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition.aurora.yaml
 */
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { ToolsStateMachineMachineFieldSchema } from '@app/tools/state-machine-machine/domain/index.js';
import { ToolsStateMachineStateFieldSchema } from '@app/tools/state-machine-state/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsStateMachineTransition, derived from cliter/tools/state-machine-transition.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsStateMachineTransitionFieldSchema: FieldSchema[] = [
  {
    name: 'id',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'machineId',
    type: 'id',
    nullable: false,
    maxLength: 36,
    createOnly: true,
  },
  {
    name: 'machine',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsStateMachineMachineFieldSchema,
  },
  {
    name: 'fromStateId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'fromState',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsStateMachineStateFieldSchema,
  },
  {
    name: 'toStateId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'toState',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsStateMachineStateFieldSchema,
  },
  {
    name: 'isAutomatic',
    type: 'boolean',
    nullable: false,
  },
  {
    name: 'roles',
    type: 'relation',
    cardinality: 'many',
    target: () => IamRoleFieldSchema,
  },
  {
    name: 'createdAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'updatedAt',
    type: 'dateTime',
    nullable: true,
  },
  {
    name: 'deletedAt',
    type: 'dateTime',
    nullable: true,
  },
];
