/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-usage-policy.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './assistant-usage-policy.graphql';

export const ASSISTANT_USAGE_POLICY_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
