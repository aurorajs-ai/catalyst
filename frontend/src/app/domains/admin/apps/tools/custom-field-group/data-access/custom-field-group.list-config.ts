/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-group.aurora.yaml
 */
import {
  deleteByIdMutation,
  fields,
  getQuery,
  paginationQuery,
} from './custom-field-group.graphql';

export const CUSTOM_FIELD_GROUP_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
