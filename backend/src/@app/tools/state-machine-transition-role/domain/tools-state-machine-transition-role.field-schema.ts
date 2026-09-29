/**
 * @aurora-catalyst-generated
 * @source cliter/tools/state-machine-transition-role.aurora.yaml
 */
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { ToolsStateMachineTransitionFieldSchema } from '@app/tools/state-machine-transition/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for ToolsStateMachineTransitionRole, derived from cliter/tools/state-machine-transition-role.aurora.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const ToolsStateMachineTransitionRoleFieldSchema: FieldSchema[] = [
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
    target: () => ToolsStateMachineTransitionFieldSchema,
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
