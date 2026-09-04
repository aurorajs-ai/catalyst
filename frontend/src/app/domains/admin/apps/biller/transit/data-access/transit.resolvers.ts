/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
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
import {
  type BillerCustomer,
  type BillerDevice,
  type BillerTransit,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { CUSTOMER_LIST_CONFIG } from '../../customer';
import { DEVICE_LIST_CONFIG } from '../../device';
import { getTransitStandaloneColumns } from '../transit.columns';
import { TRANSIT_DETAIL_CONFIG } from './transit.detail-config';
import { TRANSIT_LIST_CONFIG } from './transit.list-config';
export const transitListResolver: ResolveFn<{
  pagination: DataTableData<BillerTransit>;
  deviceOptions: BillerDevice[];
  customerOptions: BillerCustomer[];
}> = () => {
  const { queryPagination, paginationKey } = TRANSIT_LIST_CONFIG;
  const relations = getRelationsNode(getTransitStandaloneColumns());
  const pagination$ = queryPaginate<BillerTransit>(queryPagination, paginationKey, {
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
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  return forkJoin({
    pagination: pagination$,
    deviceOptions: deviceOptions$,
    customerOptions: customerOptions$,
  });
};

export const transitNewResolver: ResolveFn<{
  deviceOptions: BillerDevice[];
  customerOptions: BillerCustomer[];
}> = () => {
  const deviceOptions$ = queryGet(DEVICE_LIST_CONFIG.queryGet, DEVICE_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerDevice[]));
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  return forkJoin({ deviceOptions: deviceOptions$, customerOptions: customerOptions$ });
};

export const transitDetailResolver: ResolveFn<
  {
    item: BillerTransit | null;
    deviceOptions: BillerDevice[];
    customerOptions: BillerCustomer[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = TRANSIT_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerTransit | null),
  );
  const deviceOptions$ = queryGet(DEVICE_LIST_CONFIG.queryGet, DEVICE_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerDevice[]));
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  return forkJoin({
    item: item$,
    deviceOptions: deviceOptions$,
    customerOptions: customerOptions$,
  });
};
