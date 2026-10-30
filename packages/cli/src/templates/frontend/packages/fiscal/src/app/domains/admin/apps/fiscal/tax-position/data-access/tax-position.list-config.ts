/**
 * @aurora-catalyst-generated
 * @source cliter/fiscal/tax-position.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './tax-position.graphql';

export const TAX_POSITION_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
