/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import {
  deleteByIdMutation,
  getQuery,
  paginationQuery,
} from './administrative-area-level-3.graphql';

export const ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
