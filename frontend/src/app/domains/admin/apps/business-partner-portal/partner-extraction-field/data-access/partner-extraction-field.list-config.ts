/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './partner-extraction-field.graphql';

export const PARTNER_EXTRACTION_FIELD_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
