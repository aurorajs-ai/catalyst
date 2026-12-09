/**
 * @aurora-catalyst-generated
 * @source blueprint/common/country.module.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './country.graphql';

export const COUNTRY_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
