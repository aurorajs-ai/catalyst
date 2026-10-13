/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import {
  deleteByIdMutation,
  getQuery,
  paginationQuery,
} from './production-order-position-event.graphql';

export const PRODUCTION_ORDER_POSITION_EVENT_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
