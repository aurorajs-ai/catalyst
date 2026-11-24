/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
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
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalPartnerPaymentMethod,
  type BusinessPartnerPortalPaymentMethod,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../../business-partner';
import { PAYMENT_METHOD_LIST_CONFIG } from '../../payment-method';
import { getPartnerPaymentMethodStandaloneColumns } from '../partner-payment-method.columns';
import { PARTNER_PAYMENT_METHOD_DETAIL_CONFIG } from './partner-payment-method.detail-config';
import { PARTNER_PAYMENT_METHOD_LIST_CONFIG } from './partner-payment-method.list-config';
export const partnerPaymentMethodListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalPartnerPaymentMethod>;
}> = () => {
  const { queryPagination, paginationKey } = PARTNER_PAYMENT_METHOD_LIST_CONFIG;
  const relations = getRelationsNode(getPartnerPaymentMethodStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalPartnerPaymentMethod>(
    queryPagination,
    paginationKey,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
    },
  );
  return forkJoin({ pagination: pagination$ });
};

export const partnerPaymentMethodNewResolver: ResolveFn<{
  businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
  paymentMethodOptions: BusinessPartnerPortalPaymentMethod[];
}> = () => {
  const businessPartnerOptions$ = queryGet(
    BUSINESS_PARTNER_LIST_CONFIG.queryGet,
    BUSINESS_PARTNER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalBusinessPartner[]));
  const paymentMethodOptions$ = queryGet(
    PAYMENT_METHOD_LIST_CONFIG.queryGet,
    PAYMENT_METHOD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalPaymentMethod[]));
  return forkJoin({
    businessPartnerOptions: businessPartnerOptions$,
    paymentMethodOptions: paymentMethodOptions$,
  });
};

export const partnerPaymentMethodDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalPartnerPaymentMethod | null;
    businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
    paymentMethodOptions: BusinessPartnerPortalPaymentMethod[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PARTNER_PAYMENT_METHOD_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalPartnerPaymentMethod | null),
  );
  const businessPartnerOptions$ = queryGet(
    BUSINESS_PARTNER_LIST_CONFIG.queryGet,
    BUSINESS_PARTNER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalBusinessPartner[]));
  const paymentMethodOptions$ = queryGet(
    PAYMENT_METHOD_LIST_CONFIG.queryGet,
    PAYMENT_METHOD_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalPaymentMethod[]));
  return forkJoin({
    item: item$,
    businessPartnerOptions: businessPartnerOptions$,
    paymentMethodOptions: paymentMethodOptions$,
  });
};
