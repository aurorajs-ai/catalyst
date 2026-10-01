/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import {
  deleteByIdMutation,
  getQuery,
  paginationQuery,
} from './rules-engine-destination-code-mailbox.graphql';

export const RULES_ENGINE_DESTINATION_CODE_MAILBOX_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
