/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-transition-role.aurora.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './state-machine-transition-role.graphql';

export const STATE_MACHINE_TRANSITION_ROLE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
