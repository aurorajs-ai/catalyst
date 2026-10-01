/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-entity.aurora.yaml
 */
import { findByIdQuery, updateByIdMutation } from './rules-engine-entity.graphql';

export const RULES_ENGINE_ENTITY_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationUpdateObject: updateByIdMutation,
} as const;
