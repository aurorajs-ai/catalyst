/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity-contact.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './legal-entity-contact.graphql';

export const LEGAL_ENTITY_CONTACT_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
