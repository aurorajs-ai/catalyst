/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-entity.module.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './custom-field-entity.graphql';

export const CUSTOM_FIELD_ENTITY_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
