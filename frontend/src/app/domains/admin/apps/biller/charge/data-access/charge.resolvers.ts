/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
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
  type BillerCharge,
  type BillerCustomer,
  type BillerDevice,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { CUSTOMER_LIST_CONFIG } from '../../customer';
import { DEVICE_LIST_CONFIG } from '../../device';
import { getChargeStandaloneColumns } from '../charge.columns';
import { CHARGE_DETAIL_CONFIG } from './charge.detail-config';
import { CHARGE_LIST_CONFIG } from './charge.list-config';
export const chargeListResolver: ResolveFn<{
  pagination: DataTableData<BillerCharge>;
  customerOptions: BillerCustomer[];
  deviceOptions: BillerDevice[];
}> = () => {
  const { queryPagination, paginationKey } = CHARGE_LIST_CONFIG;
  const relations = getRelationsNode(getChargeStandaloneColumns());
  const pagination$ = queryPaginate<BillerCharge>(queryPagination, paginationKey, {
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
  const deviceOptions$ = queryGet(DEVICE_LIST_CONFIG.queryGet, DEVICE_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerDevice[]));
  return forkJoin({
    pagination: pagination$,
    customerOptions: customerOptions$,
    deviceOptions: deviceOptions$,
  });
};

export const chargeNewResolver: ResolveFn<{
  customerOptions: BillerCustomer[];
  deviceOptions: BillerDevice[];
}> = () => {
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  const deviceOptions$ = queryGet(DEVICE_LIST_CONFIG.queryGet, DEVICE_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerDevice[]));
  return forkJoin({ customerOptions: customerOptions$, deviceOptions: deviceOptions$ });
};

export const chargeDetailResolver: ResolveFn<
  {
    item: BillerCharge | null;
    customerOptions: BillerCustomer[];
    deviceOptions: BillerDevice[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = CHARGE_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerCharge | null),
  );
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  const deviceOptions$ = queryGet(DEVICE_LIST_CONFIG.queryGet, DEVICE_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerDevice[]));
  return forkJoin({
    item: item$,
    customerOptions: customerOptions$,
    deviceOptions: deviceOptions$,
  });
};
