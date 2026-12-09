/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import { AutomationStateMachineTransitionFieldSchema } from '@app/automation/state-machine-transition/domain/index.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for AutomationStateMachineTransitionRole, derived from blueprint/automation/state-machine-transition-role.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const AutomationStateMachineTransitionRoleFieldSchema: FieldSchema[] = [
  {
    name: 'stateMachineTransitionId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'stateMachineTransition',
    type: 'relation',
    cardinality: 'one',
    target: () => AutomationStateMachineTransitionFieldSchema,
  },
  {
    name: 'roleId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'role',
    type: 'relation',
    cardinality: 'one',
    target: () => IamRoleFieldSchema,
  },
];
