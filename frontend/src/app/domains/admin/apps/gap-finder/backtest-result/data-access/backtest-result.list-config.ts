/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './backtest-result.graphql';

export const BACKTEST_RESULT_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
