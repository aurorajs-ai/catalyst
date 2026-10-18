/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-extraction-field.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './partner-extraction-field.graphql';

export const PARTNER_EXTRACTION_FIELD_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
