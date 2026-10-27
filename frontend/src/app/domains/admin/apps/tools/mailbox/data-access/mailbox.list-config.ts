/**
 * @aurora-catalyst-generated
 * @source cliter/tools/mailbox.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './mailbox.graphql';

export const MAILBOX_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
