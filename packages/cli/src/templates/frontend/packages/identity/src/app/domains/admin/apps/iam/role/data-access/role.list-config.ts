/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { deleteByIdMutation, paginationQuery } from './role.graphql';

export const ROLE_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
