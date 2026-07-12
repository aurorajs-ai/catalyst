/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { deleteByIdMutation, fields, getQuery, paginationQuery } from './tenant.graphql';

export const TENANT_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
