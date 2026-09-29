/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/stateful-item.aurora.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './stateful-item.graphql';

export const STATEFUL_ITEM_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
