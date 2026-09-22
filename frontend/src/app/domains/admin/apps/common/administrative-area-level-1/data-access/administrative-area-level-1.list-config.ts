/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-1.aurora.yaml
 */
import {
  deleteByIdMutation,
  getQuery,
  paginationQuery,
} from './administrative-area-level-1.graphql';

export const ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
