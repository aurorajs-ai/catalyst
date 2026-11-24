/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './account.graphql';

export const ACCOUNT_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
