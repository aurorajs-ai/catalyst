/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition-role.module.yaml
 */
import {
  deleteByIdMutation,
  getQuery,
  paginationQuery,
} from './state-machine-transition-role.graphql';

export const STATE_MACHINE_TRANSITION_ROLE_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
