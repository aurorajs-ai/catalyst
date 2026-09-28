/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './tax-fiscal-position.graphql';

export const TAX_FISCAL_POSITION_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
