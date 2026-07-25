/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './decision.graphql';

export const DECISION_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
