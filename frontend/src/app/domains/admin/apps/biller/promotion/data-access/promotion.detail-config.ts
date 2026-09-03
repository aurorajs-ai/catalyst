/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './promotion.graphql';

export const PROMOTION_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
