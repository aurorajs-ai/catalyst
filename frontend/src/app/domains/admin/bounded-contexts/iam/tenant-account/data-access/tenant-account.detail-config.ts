/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import {
  createMutation,
  fields,
  findByIdQuery,
  updateByIdMutation,
} from './tenant-account.graphql';

export const TENANT_ACCOUNT_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
  fields,
} as const;
