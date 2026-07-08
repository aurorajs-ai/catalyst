/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { deleteByIdMutation, fields, getQuery, paginationQuery } from './sap-sync-state.graphql';

export const SAP_SYNC_STATE_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
