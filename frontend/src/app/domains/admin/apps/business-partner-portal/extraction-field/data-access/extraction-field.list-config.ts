/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/extraction-field.aurora.yaml
 */
import { getQuery, paginationQuery } from './extraction-field.graphql';

export const EXTRACTION_FIELD_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
} as const;
