/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.module.yaml
 */
import { deleteByIdMutation, paginationQuery } from './permission.graphql';

export const PERMISSION_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
