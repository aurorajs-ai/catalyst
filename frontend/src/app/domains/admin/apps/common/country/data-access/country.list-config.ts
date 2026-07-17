/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import { deleteByIdMutation, fields, getQuery, paginationQuery } from './country.graphql';

export const COUNTRY_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
