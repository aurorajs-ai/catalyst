/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-category.aurora.yaml
 */
import { getQuery, paginationQuery } from './state-machine-category.graphql';

export const STATE_MACHINE_CATEGORY_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
} as const;
