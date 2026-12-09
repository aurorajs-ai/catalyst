/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './assistant-usage-policy.graphql';

export const ASSISTANT_USAGE_POLICY_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
