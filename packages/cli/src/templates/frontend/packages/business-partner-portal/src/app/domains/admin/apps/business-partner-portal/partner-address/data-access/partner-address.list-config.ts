/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-address.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './partner-address.graphql';

export const PARTNER_ADDRESS_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
