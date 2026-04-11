/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { deleteByIdMutation, fields, paginationQuery } from './tag.graphql';

export const TAG_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
