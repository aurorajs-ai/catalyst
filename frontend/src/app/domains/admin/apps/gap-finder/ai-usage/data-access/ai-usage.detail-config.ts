/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './ai-usage.graphql';

export const AI_USAGE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
