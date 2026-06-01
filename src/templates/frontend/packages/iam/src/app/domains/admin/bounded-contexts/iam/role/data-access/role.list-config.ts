/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { deleteByIdMutation, fields, paginationQuery } from './role.graphql';

export const ROLE_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
