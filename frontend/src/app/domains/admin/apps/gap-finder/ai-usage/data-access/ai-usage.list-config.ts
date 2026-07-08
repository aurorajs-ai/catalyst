/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { deleteByIdMutation, fields, getQuery, paginationQuery } from './ai-usage.graphql';

export const AI_USAGE_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
