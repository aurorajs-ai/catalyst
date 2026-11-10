/**
 * @aurora-catalyst-generated
 * @source cliter/tools/file-storage.module.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './file-storage.graphql';

export const FILE_STORAGE_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
