/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { getQuery, paginationQuery } from './purchase-invoice-trace.graphql';

export const PURCHASE_INVOICE_TRACE_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
} as const;
