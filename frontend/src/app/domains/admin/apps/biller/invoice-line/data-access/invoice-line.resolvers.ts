/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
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
import { type BillerDevice, type BillerInvoiceLine } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { DEVICE_LIST_CONFIG } from '../../device';
import { getInvoiceLineStandaloneColumns } from '../invoice-line.columns';
import { INVOICE_LINE_DETAIL_CONFIG } from './invoice-line.detail-config';
import { INVOICE_LINE_LIST_CONFIG } from './invoice-line.list-config';
export const invoiceLineListResolver: ResolveFn<{
  pagination: DataTableData<BillerInvoiceLine>;
  deviceOptions: BillerDevice[];
}> = () => {
  const { queryPagination, paginationKey } = INVOICE_LINE_LIST_CONFIG;
  const relations = getRelationsNode(getInvoiceLineStandaloneColumns());
  const pagination$ = queryPaginate<BillerInvoiceLine>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const deviceOptions$ = queryGet(DEVICE_LIST_CONFIG.queryGet, DEVICE_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerDevice[]));
  return forkJoin({ pagination: pagination$, deviceOptions: deviceOptions$ });
};

export const invoiceLineNewResolver: ResolveFn<{
  deviceOptions: BillerDevice[];
}> = () => {
  const deviceOptions$ = queryGet(DEVICE_LIST_CONFIG.queryGet, DEVICE_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerDevice[]));
  return forkJoin({ deviceOptions: deviceOptions$ });
};

export const invoiceLineDetailResolver: ResolveFn<
  {
    item: BillerInvoiceLine | null;
    deviceOptions: BillerDevice[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = INVOICE_LINE_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerInvoiceLine | null),
  );
  const deviceOptions$ = queryGet(DEVICE_LIST_CONFIG.queryGet, DEVICE_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerDevice[]));
  return forkJoin({ item: item$, deviceOptions: deviceOptions$ });
};
