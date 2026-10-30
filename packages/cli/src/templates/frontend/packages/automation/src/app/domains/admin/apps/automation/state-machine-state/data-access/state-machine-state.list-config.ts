/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-state.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './state-machine-state.graphql';

export const STATE_MACHINE_STATE_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
