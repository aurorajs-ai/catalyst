/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-field.aurora.yaml
 */
import { getQuery, paginationQuery } from './rules-engine-field.graphql';

export const RULES_ENGINE_FIELD_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
} as const;
