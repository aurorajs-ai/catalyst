/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './role.graphql';

export const ROLE_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
