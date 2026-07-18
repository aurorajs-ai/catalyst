/**
 * @aurora-catalyst-generated
 * @source cliter/common/lang.aurora.yaml
 */
import { deleteByIdMutation, fields, getQuery, paginationQuery } from './lang.graphql';

export const LANG_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
