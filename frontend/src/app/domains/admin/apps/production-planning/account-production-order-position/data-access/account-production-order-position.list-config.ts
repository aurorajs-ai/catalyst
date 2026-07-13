/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import {
  deleteByIdMutation,
  fields,
  getQuery,
  paginationQuery,
} from './account-production-order-position.graphql';

export const ACCOUNT_PRODUCTION_ORDER_POSITION_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
