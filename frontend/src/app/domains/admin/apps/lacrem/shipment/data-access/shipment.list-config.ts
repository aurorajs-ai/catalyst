/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { getQuery, paginationQuery } from './shipment.graphql';

export const SHIPMENT_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
} as const;
