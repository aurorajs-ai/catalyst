/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { deleteByIdMutation, fields, paginationQuery } from './refresh-token.graphql';

export const REFRESH_TOKEN_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
