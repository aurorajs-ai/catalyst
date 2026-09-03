/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './tariff.graphql';

export const TARIFF_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
