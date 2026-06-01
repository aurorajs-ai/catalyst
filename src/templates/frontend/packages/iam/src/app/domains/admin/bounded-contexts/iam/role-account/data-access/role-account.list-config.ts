/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { deleteByIdMutation, fields, paginationQuery } from './role-account.graphql';

export const ROLE_ACCOUNT_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
