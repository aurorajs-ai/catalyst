/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { findByIdQuery, updateByIdMutation } from './rules-engine-operator.graphql';

export const RULES_ENGINE_OPERATOR_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationUpdateObject: updateByIdMutation,
} as const;
