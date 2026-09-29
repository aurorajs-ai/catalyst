/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position-tax.aurora.yaml
 */
import {
  deleteByIdMutation,
  getQuery,
  paginationQuery,
} from './purchase-invoice-position-tax.graphql';

export const PURCHASE_INVOICE_POSITION_TAX_LIST_CONFIG = {
  queryPagination: paginationQuery,
  paginationKey: 'pagination',
  queryGet: getQuery,
  getKey: 'objects',
  mutationDeleteObjectById: deleteByIdMutation,
} as const;
