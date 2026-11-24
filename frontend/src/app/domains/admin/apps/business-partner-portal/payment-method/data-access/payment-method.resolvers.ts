/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BusinessPartnerPortalPaymentMethod } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { PAYMENT_METHOD_DETAIL_CONFIG } from './payment-method.detail-config';
import { PAYMENT_METHOD_LIST_CONFIG } from './payment-method.list-config';
export const paymentMethodListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalPaymentMethod>
> = () => {
  const { queryPagination, paginationKey } = PAYMENT_METHOD_LIST_CONFIG;
  return queryPaginate<BusinessPartnerPortalPaymentMethod>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const paymentMethodNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const paymentMethodDetailResolver: ResolveFn<BusinessPartnerPortalPaymentMethod | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PAYMENT_METHOD_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalPaymentMethod | null),
  );
};
