/**
 * @aurora-catalyst-generated
 * @source cliter/fiscal/tax.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './tax.graphql';

export const TAX_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
