/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import {
  createMutation,
  findByIdQuery,
  updateByIdMutation,
} from './role-account.graphql';

export const ROLE_ACCOUNT_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
