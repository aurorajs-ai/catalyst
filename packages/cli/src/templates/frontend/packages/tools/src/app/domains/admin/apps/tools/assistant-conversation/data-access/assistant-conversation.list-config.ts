/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-conversation.module.yaml
 */
import { getQuery, paginationQuery } from './assistant-conversation.graphql';

export const ASSISTANT_CONVERSATION_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
} as const;
