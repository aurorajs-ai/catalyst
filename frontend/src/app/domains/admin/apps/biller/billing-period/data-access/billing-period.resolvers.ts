/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BillerBillingPeriod } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getBillingPeriodStandaloneColumns } from '../billing-period.columns';
import { BILLING_PERIOD_DETAIL_CONFIG } from './billing-period.detail-config';
import { BILLING_PERIOD_LIST_CONFIG } from './billing-period.list-config';
export const billingPeriodListResolver: ResolveFn<DataTableData<BillerBillingPeriod>> = () => {
  const { queryPagination, paginationKey } = BILLING_PERIOD_LIST_CONFIG;
  const relations = getRelationsNode(getBillingPeriodStandaloneColumns());
  return queryPaginate<BillerBillingPeriod>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const billingPeriodNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const billingPeriodDetailResolver: ResolveFn<BillerBillingPeriod | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = BILLING_PERIOD_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerBillingPeriod | null),
  );
};
