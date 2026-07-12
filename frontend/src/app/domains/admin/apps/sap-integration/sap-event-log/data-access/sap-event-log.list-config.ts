/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { deleteByIdMutation, fields, getQuery, paginationQuery } from './sap-event-log.graphql';

export const SAP_EVENT_LOG_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
  fields,
} as const;
