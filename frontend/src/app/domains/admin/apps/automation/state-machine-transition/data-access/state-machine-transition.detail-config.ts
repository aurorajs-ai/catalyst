/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-transition.aurora.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './state-machine-transition.graphql';

export const STATE_MACHINE_TRANSITION_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
