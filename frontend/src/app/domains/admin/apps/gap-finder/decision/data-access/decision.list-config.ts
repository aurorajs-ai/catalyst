/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { deleteByIdMutation, fields, getQuery, paginationQuery } from './decision.graphql';

export const DECISION_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
