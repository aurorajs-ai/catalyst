/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { createMutation, fields, findByIdQuery, updateByIdMutation } from './account.graphql';

export const ACCOUNT_DETAIL_CONFIG = {
  queryObject: findByIdQuery,
  objectKey: 'object',
  mutationCreateObject: createMutation,
  mutationUpdateObject: updateByIdMutation,
  fields,
} as const;
