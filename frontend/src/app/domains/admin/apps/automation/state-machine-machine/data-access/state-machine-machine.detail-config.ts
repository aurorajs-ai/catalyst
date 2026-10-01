/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-machine.aurora.yaml
 */
import { findByIdQuery, updateByIdMutation } from './state-machine-machine.graphql';

export const STATE_MACHINE_MACHINE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationUpdateObject: updateByIdMutation,
} as const;
