/**
 * @aurora-catalyst-generated
 * @source cliter/fiscal/position.module.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './position.graphql';

export const POSITION_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
