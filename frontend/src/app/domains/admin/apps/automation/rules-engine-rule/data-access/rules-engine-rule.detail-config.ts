/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './rules-engine-rule.graphql';

export const RULES_ENGINE_RULE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
