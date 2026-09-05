/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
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
import { type BillerBillingRun } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getBillingRunStandaloneColumns } from '../billing-run.columns';
import { BILLING_RUN_DETAIL_CONFIG } from './billing-run.detail-config';
import { BILLING_RUN_LIST_CONFIG } from './billing-run.list-config';
export const billingRunListResolver: ResolveFn<DataTableData<BillerBillingRun>> = () => {
  const { queryPagination, paginationKey } = BILLING_RUN_LIST_CONFIG;
  const relations = getRelationsNode(getBillingRunStandaloneColumns());
  return queryPaginate<BillerBillingRun>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const billingRunNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const billingRunDetailResolver: ResolveFn<BillerBillingRun | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = BILLING_RUN_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerBillingRun | null),
  );
};
