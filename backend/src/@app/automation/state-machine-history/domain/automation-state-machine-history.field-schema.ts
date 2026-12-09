/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-history.module.yaml
 */
import { AutomationStateMachineMachineFieldSchema } from '@app/automation/state-machine-machine/domain/index.js';
import { AutomationStateMachineStateFieldSchema } from '@app/automation/state-machine-state/domain/index.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationStateMachineHistory, derived from blueprint/automation/state-machine-history.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationStateMachineHistoryFieldSchema: FieldSchema[] = [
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
    target: () => AutomationStateMachineMachineFieldSchema,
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
    name: 'accountId',
    type: 'id',
    nullable: true,
    maxLength: 36,
  },
  {
    name: 'account',
    type: 'relation',
    cardinality: 'one',
    target: () => IamAccountFieldSchema,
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
