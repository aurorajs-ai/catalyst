/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './role.graphql';

export const ROLE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
