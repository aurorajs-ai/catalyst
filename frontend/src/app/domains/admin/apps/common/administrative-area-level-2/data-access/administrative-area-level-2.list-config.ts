/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import {
  deleteByIdMutation,
  getQuery,
  paginationQuery,
} from './administrative-area-level-2.graphql';

export const ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
