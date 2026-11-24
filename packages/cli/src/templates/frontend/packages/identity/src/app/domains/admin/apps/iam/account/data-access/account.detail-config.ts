/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { createMutation, findByIdQuery, updateByIdMutation } from './account.graphql';

export const ACCOUNT_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
} as const;
