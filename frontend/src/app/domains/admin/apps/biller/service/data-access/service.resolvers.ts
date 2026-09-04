/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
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
import { type BillerCustomer, type BillerService } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { CUSTOMER_LIST_CONFIG } from '../../customer';
import { getServiceStandaloneColumns } from '../service.columns';
import { SERVICE_DETAIL_CONFIG } from './service.detail-config';
import { SERVICE_LIST_CONFIG } from './service.list-config';
export const serviceListResolver: ResolveFn<{
  pagination: DataTableData<BillerService>;
  customerOptions: BillerCustomer[];
}> = () => {
  const { queryPagination, paginationKey } = SERVICE_LIST_CONFIG;
  const relations = getRelationsNode(getServiceStandaloneColumns());
  const pagination$ = queryPaginate<BillerService>(queryPagination, paginationKey, {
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

export const serviceNewResolver: ResolveFn<{
  customerOptions: BillerCustomer[];
}> = () => {
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  return forkJoin({ customerOptions: customerOptions$ });
};

export const serviceDetailResolver: ResolveFn<
  {
    item: BillerService | null;
    customerOptions: BillerCustomer[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = SERVICE_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerService | null),
  );
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  return forkJoin({ item: item$, customerOptions: customerOptions$ });
};
