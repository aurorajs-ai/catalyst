/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-history.aurora.yaml
 */
import { ToolsStateMachineMachineFieldSchema } from '@app/tools/state-machine-machine/domain/index.js';
import { ToolsStateMachineStateFieldSchema } from '@app/tools/state-machine-state/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsStateMachineHistory, derived from cliter/tools/state-machine-history.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsStateMachineHistoryFieldSchema: FieldSchema[] = [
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
  },
  {
    name: 'machine',
    type: 'relation',
    cardinality: 'one',
    target: () => ToolsStateMachineMachineFieldSchema,
  },
  {
    name: 'itemId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'fromStateId',
    type: 'id',
    nullable: true,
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
    name: 'accountId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'isAutomatic',
    type: 'boolean',
    nullable: false,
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
