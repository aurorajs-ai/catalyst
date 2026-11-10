/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './key-value.graphql';

export const KEY_VALUE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
