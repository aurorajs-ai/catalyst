/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-pull-record.aurora.yaml
 */
import { deleteByIdMutation, getQuery, paginationQuery } from './sap-pull-record.graphql';

export const SAP_PULL_RECORD_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
