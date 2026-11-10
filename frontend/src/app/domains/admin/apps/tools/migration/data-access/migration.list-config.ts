/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.module.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './migration.graphql';

export const MIGRATION_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
