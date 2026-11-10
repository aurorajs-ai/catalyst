/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.module.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './procedure.graphql';

export const PROCEDURE_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
