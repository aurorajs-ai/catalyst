/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './app.graphql';

export const APP_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
