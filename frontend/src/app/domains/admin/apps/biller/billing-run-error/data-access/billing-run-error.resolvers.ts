/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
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
import { type BillerBillingRunError, type BillerCustomer } from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { CUSTOMER_LIST_CONFIG } from '../../customer';
import { getBillingRunErrorStandaloneColumns } from '../billing-run-error.columns';
import { BILLING_RUN_ERROR_DETAIL_CONFIG } from './billing-run-error.detail-config';
import { BILLING_RUN_ERROR_LIST_CONFIG } from './billing-run-error.list-config';
export const billingRunErrorListResolver: ResolveFn<{
  pagination: DataTableData<BillerBillingRunError>;
  customerOptions: BillerCustomer[];
}> = () => {
  const { queryPagination, paginationKey } = BILLING_RUN_ERROR_LIST_CONFIG;
  const relations = getRelationsNode(getBillingRunErrorStandaloneColumns());
  const pagination$ = queryPaginate<BillerBillingRunError>(queryPagination, paginationKey, {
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

export const billingRunErrorNewResolver: ResolveFn<{
  customerOptions: BillerCustomer[];
}> = () => {
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  return forkJoin({ customerOptions: customerOptions$ });
};

export const billingRunErrorDetailResolver: ResolveFn<
  {
    item: BillerBillingRunError | null;
    customerOptions: BillerCustomer[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = BILLING_RUN_ERROR_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerBillingRunError | null),
  );
  const customerOptions$ = queryGet(CUSTOMER_LIST_CONFIG.queryGet, CUSTOMER_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as BillerCustomer[]));
  return forkJoin({ item: item$, customerOptions: customerOptions$ });
};
