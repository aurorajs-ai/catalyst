/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BillerBillingCycle } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { BILLING_CYCLE_DETAIL_CONFIG } from './billing-cycle.detail-config';
import { BILLING_CYCLE_LIST_CONFIG } from './billing-cycle.list-config';
export const billingCycleListResolver: ResolveFn<DataTableData<BillerBillingCycle>> = () => {
  const { queryPagination, paginationKey } = BILLING_CYCLE_LIST_CONFIG;
  return queryPaginate<BillerBillingCycle>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const billingCycleNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const billingCycleDetailResolver: ResolveFn<BillerBillingCycle | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = BILLING_CYCLE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerBillingCycle | null),
  );
};
