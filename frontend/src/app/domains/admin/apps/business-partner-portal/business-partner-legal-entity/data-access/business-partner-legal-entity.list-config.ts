/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import {
  deleteByIdMutation,
  getQuery,
  paginationQuery,
} from './business-partner-legal-entity.graphql';

export const BUSINESS_PARTNER_LEGAL_ENTITY_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
