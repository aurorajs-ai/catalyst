/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-method.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './payment-method.graphql';

export const PAYMENT_METHOD_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
