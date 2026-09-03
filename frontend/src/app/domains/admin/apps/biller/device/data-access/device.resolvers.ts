/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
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
  type BillerTariff,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { CUSTOMER_LIST_CONFIG } from '../../customer';
import { TARIFF_LIST_CONFIG } from '../../tariff';
import { getDeviceStandaloneColumns } from '../device.columns';
import { DEVICE_DETAIL_CONFIG } from './device.detail-config';
import { DEVICE_LIST_CONFIG } from './device.list-config';
export const deviceListResolver: ResolveFn<{
  pagination: DataTableData<BillerDevice>;
  customerOptions: BillerCustomer[];
  tariffOptions: BillerTariff[];
}> = () => {
  const { queryPagination, paginationKey } = DEVICE_LIST_CONFIG;
  const relations = getRelationsNode(getDeviceStandaloneColumns());
  const pagination$ = queryPaginate<BillerDevice>(queryPagination, paginationKey, {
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
  const tariffOptions$ = queryGet(TARIFF_LIST_CONFIG.queryGet, TARIFF_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerTariff[]));
  return forkJoin({
    pagination: pagination$,
    customerOptions: customerOptions$,
    tariffOptions: tariffOptions$,
  });
};

export const deviceNewResolver: ResolveFn<{
  customerOptions: BillerCustomer[];
  tariffOptions: BillerTariff[];
}> = () => {
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  const tariffOptions$ = queryGet(TARIFF_LIST_CONFIG.queryGet, TARIFF_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerTariff[]));
  return forkJoin({ customerOptions: customerOptions$, tariffOptions: tariffOptions$ });
};

export const deviceDetailResolver: ResolveFn<
  {
    item: BillerDevice | null;
    customerOptions: BillerCustomer[];
    tariffOptions: BillerTariff[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = DEVICE_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerDevice | null),
  );
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  const tariffOptions$ = queryGet(TARIFF_LIST_CONFIG.queryGet, TARIFF_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerTariff[]));
  return forkJoin({
    item: item$,
    customerOptions: customerOptions$,
    tariffOptions: tariffOptions$,
  });
};
