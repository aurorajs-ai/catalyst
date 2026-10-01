/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action-type.aurora.yaml
 */
import { findByIdQuery, updateByIdMutation } from './rules-engine-action-type.graphql';

export const RULES_ENGINE_ACTION_TYPE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationUpdateObject: updateByIdMutation,
} as const;
