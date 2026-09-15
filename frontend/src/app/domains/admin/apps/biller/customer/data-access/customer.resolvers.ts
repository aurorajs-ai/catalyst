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
import { catchError, forkJoin, map, of, type Observable } from 'rxjs';
import { BILLING_CYCLE_LIST_CONFIG } from '../../billing-cycle';
import { getCustomerStandaloneColumns } from '../customer.columns';
import { CUSTOMER_DETAIL_CONFIG } from './customer.detail-config';
import { CUSTOMER_LIST_CONFIG } from './customer.list-config';

// The cycle master is read here only as a supporting list for a dropdown, never this screen's own
// data. An operator whose roles lack `biller.billingCycle.get` still has every right to see and
// edit customers, so a refused read degrades to an empty list instead of failing the whole
// forkJoin and taking the customer screen down with it.
function queryBillingCycleOptions(): Observable<BillerBillingCycle[]> {
  return queryGet(BILLING_CYCLE_LIST_CONFIG.queryGet, BILLING_CYCLE_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(
    map((rows) => rows as BillerBillingCycle[]),
    catchError(() => of([] as BillerBillingCycle[])),
  );
}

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
  return forkJoin({ pagination: pagination$, billingCycleOptions: queryBillingCycleOptions() });
};

export const customerNewResolver: ResolveFn<{
  billingCycleOptions: BillerBillingCycle[];
}> = () => {
  return forkJoin({ billingCycleOptions: queryBillingCycleOptions() });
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
  return forkJoin({ item: item$, billingCycleOptions: queryBillingCycleOptions() });
};
