/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { deleteByIdMutation, fields, getQuery, paginationQuery } from './app-account.graphql';

export const APP_ACCOUNT_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
