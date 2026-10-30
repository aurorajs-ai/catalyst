/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-operator.aurora.yaml
 */
import { findByIdQuery, updateByIdMutation } from './rules-engine-operator.graphql';

export const RULES_ENGINE_OPERATOR_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationUpdateObject: updateByIdMutation,
} as const;
