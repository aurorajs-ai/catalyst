/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { AutomationStateMachineMachineFieldSchema } from '@app/automation/state-machine-machine/domain/index.js';
import { AutomationStateMachineStateFieldSchema } from '@app/automation/state-machine-state/domain/index.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationStateMachineTransition, derived from blueprint/automation/state-machine-transition.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationStateMachineTransitionFieldSchema: FieldSchema[] = [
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
    target: () => AutomationStateMachineMachineFieldSchema,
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
    target: () => AutomationStateMachineStateFieldSchema,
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
    target: () => AutomationStateMachineStateFieldSchema,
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
