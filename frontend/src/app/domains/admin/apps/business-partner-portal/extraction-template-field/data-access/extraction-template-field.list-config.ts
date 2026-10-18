/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/extraction-template-field.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './extraction-template-field.graphql';

export const EXTRACTION_TEMPLATE_FIELD_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
