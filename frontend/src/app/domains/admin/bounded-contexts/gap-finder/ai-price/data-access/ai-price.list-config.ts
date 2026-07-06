/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { deleteByIdMutation, fields, getQuery, paginationQuery } from './ai-price.graphql';

export const AI_PRICE_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
