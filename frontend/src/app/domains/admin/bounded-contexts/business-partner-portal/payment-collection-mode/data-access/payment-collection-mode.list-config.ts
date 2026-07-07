/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import {
  deleteByIdMutation,
  fields,
  getQuery,
  paginationQuery,
} from './payment-collection-mode.graphql';

export const PAYMENT_COLLECTION_MODE_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
