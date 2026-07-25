/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BusinessPartnerPortalPaymentMode } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { PAYMENT_MODE_DETAIL_CONFIG } from './payment-mode.detail-config';
import { PAYMENT_MODE_LIST_CONFIG } from './payment-mode.list-config';
export const paymentModeListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalPaymentMode>
> = () => {
  const { queryPagination, paginationKey } = PAYMENT_MODE_LIST_CONFIG;
  return queryPaginate<BusinessPartnerPortalPaymentMode>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const paymentModeNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const paymentModeDetailResolver: ResolveFn<BusinessPartnerPortalPaymentMode | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PAYMENT_MODE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalPaymentMode | null),
  );
};
