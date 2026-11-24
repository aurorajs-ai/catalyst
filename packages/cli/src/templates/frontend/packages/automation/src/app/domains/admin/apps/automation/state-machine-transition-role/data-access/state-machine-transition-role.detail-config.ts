/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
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
