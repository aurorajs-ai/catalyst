/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './partner-payment-method.graphql';

export const PARTNER_PAYMENT_METHOD_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
