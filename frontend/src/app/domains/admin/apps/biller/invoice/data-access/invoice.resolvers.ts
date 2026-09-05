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

export const invoiceNewResolver: ResolveFn<{
  customerOptions: BillerCustomer[];
}> = () => {
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  return forkJoin({ customerOptions: customerOptions$ });
};

export const invoiceDetailResolver: ResolveFn<
  {
    item: BillerInvoice | null;
    customerOptions: BillerCustomer[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = INVOICE_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerInvoice | null),
  );
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  return forkJoin({ item: item$, customerOptions: customerOptions$ });
};
