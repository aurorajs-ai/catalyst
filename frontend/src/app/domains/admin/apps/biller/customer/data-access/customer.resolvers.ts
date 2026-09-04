/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BillerCustomer } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { CUSTOMER_DETAIL_CONFIG } from './customer.detail-config';
import { CUSTOMER_LIST_CONFIG } from './customer.list-config';
export const customerListResolver: ResolveFn<DataTableData<BillerCustomer>> = () => {
  const { queryPagination, paginationKey } = CUSTOMER_LIST_CONFIG;
  return queryPaginate<BillerCustomer>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const customerNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const customerDetailResolver: ResolveFn<BillerCustomer | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = CUSTOMER_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BillerCustomer | null),
  );
};
