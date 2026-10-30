/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-machine.aurora.yaml
 */
import { getQuery, paginationQuery } from './state-machine-machine.graphql';

export const STATE_MACHINE_MACHINE_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
} as const;
