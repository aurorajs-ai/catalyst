/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryGet,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BillerCustomer, type BillerInvoice } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { CUSTOMER_LIST_CONFIG } from '../../customer';
import { getInvoiceStandaloneColumns } from '../invoice.columns';
import { INVOICE_DETAIL_CONFIG } from './invoice.detail-config';
import { INVOICE_LIST_CONFIG } from './invoice.list-config';
export const invoiceListResolver: ResolveFn<{
  pagination: DataTableData<BillerInvoice>;
  customerOptions: BillerCustomer[];
}> = () => {
  const { queryPagination, paginationKey } = INVOICE_LIST_CONFIG;
  const relations = getRelationsNode(getInvoiceStandaloneColumns());
  const pagination$ = queryPaginate<BillerInvoice>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  return forkJoin({ pagination: pagination$, customerOptions: customerOptions$ });
};

// #region customizations
// No `invoiceNewResolver` (T-98): the invoice/new route is gone — the invoice is produced by the
// billing cycle, nobody creates one by hand from the UI — so nothing resolves for it any more.
// #endregion

export const invoiceDetailResolver: ResolveFn<BillerInvoice | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = INVOICE_DETAIL_CONFIG;
  // #region customizations
  // Eager-load the invoice's lines (T-98): selecting `lines { ... }` in the GraphQL
  // fragment is NOT enough — only `constraint.relations` makes the backend build the
  // Drizzle `with`, otherwise `item.lines` comes back null. Same mechanism as
  // purchase-invoice-header.resolvers.ts. No more `customerOptions` here either: it only
  // ever fed the now-removed `<au-invoice-form>` customer picker.
  return queryFindById(queryObject, objectKey, id, {
    constraint: { relations: { lines: true } },
  }).pipe(map((item) => (item ?? null) as BillerInvoice | null));
  // #endregion
};
