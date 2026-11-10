/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.module.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './lang.graphql';

export const LANG_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
