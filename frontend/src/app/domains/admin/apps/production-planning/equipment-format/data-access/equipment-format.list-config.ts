/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './equipment-format.graphql';

export const EQUIPMENT_FORMAT_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
