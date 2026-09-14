/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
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
import { type BillerBillingCycle, type BillerCustomer } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { BILLING_CYCLE_LIST_CONFIG } from '../../billing-cycle';
import { getCustomerStandaloneColumns } from '../customer.columns';
import { CUSTOMER_DETAIL_CONFIG } from './customer.detail-config';
import { CUSTOMER_LIST_CONFIG } from './customer.list-config';
export const customerListResolver: ResolveFn<{
  pagination: DataTableData<BillerCustomer>;
  billingCycleOptions: BillerBillingCycle[];
}> = () => {
  const { queryPagination, paginationKey } = CUSTOMER_LIST_CONFIG;
  const relations = getRelationsNode(getCustomerStandaloneColumns());
  const pagination$ = queryPaginate<BillerCustomer>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
  const billingCycleOptions$ = queryGet(
    BILLING_CYCLE_LIST_CONFIG.queryGet,
    BILLING_CYCLE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BillerBillingCycle[]));
  return forkJoin({ pagination: pagination$, billingCycleOptions: billingCycleOptions$ });
};

export const customerNewResolver: ResolveFn<{
  billingCycleOptions: BillerBillingCycle[];
}> = () => {
  const billingCycleOptions$ = queryGet(
    BILLING_CYCLE_LIST_CONFIG.queryGet,
    BILLING_CYCLE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BillerBillingCycle[]));
  return forkJoin({ billingCycleOptions: billingCycleOptions$ });
};

export const customerDetailResolver: ResolveFn<
  {
    item: BillerCustomer | null;
    billingCycleOptions: BillerBillingCycle[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = CUSTOMER_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerCustomer | null),
  );
  const billingCycleOptions$ = queryGet(
    BILLING_CYCLE_LIST_CONFIG.queryGet,
    BILLING_CYCLE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BillerBillingCycle[]));
  return forkJoin({ item: item$, billingCycleOptions: billingCycleOptions$ });
};
