/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { getQuery, paginationQuery } from './purchase-invoice-tax-breakdown.graphql';

export const PURCHASE_INVOICE_TAX_BREAKDOWN_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
} as const;
