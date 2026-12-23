/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { getQuery, paginationQuery } from './agent.graphql';

export const AGENT_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
} as const;
