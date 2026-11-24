/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './lang.graphql';

export const LANG_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
