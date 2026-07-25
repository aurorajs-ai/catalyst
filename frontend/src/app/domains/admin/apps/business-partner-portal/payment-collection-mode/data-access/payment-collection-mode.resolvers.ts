/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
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
  type BusinessPartnerPortalPaymentCollectionMode,
  type BusinessPartnerPortalPaymentMode,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../../business-partner';
import { PAYMENT_MODE_LIST_CONFIG } from '../../payment-mode';
import { getPaymentCollectionModeStandaloneColumns } from '../payment-collection-mode.columns';
import { PAYMENT_COLLECTION_MODE_DETAIL_CONFIG } from './payment-collection-mode.detail-config';
import { PAYMENT_COLLECTION_MODE_LIST_CONFIG } from './payment-collection-mode.list-config';
export const paymentCollectionModeListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalPaymentCollectionMode>;
  businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
  paymentModeOptions: BusinessPartnerPortalPaymentMode[];
}> = () => {
  const { queryPagination, paginationKey } = PAYMENT_COLLECTION_MODE_LIST_CONFIG;
  const relations = getRelationsNode(getPaymentCollectionModeStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalPaymentCollectionMode>(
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
  const businessPartnerOptions$ = queryGet(
    BUSINESS_PARTNER_LIST_CONFIG.queryGet,
    BUSINESS_PARTNER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalBusinessPartner[]));
  const paymentModeOptions$ = queryGet(
    PAYMENT_MODE_LIST_CONFIG.queryGet,
    PAYMENT_MODE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalPaymentMode[]));
  return forkJoin({
    pagination: pagination$,
    businessPartnerOptions: businessPartnerOptions$,
    paymentModeOptions: paymentModeOptions$,
  });
};

export const paymentCollectionModeNewResolver: ResolveFn<{
  businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
  paymentModeOptions: BusinessPartnerPortalPaymentMode[];
}> = () => {
  const businessPartnerOptions$ = queryGet(
    BUSINESS_PARTNER_LIST_CONFIG.queryGet,
    BUSINESS_PARTNER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalBusinessPartner[]));
  const paymentModeOptions$ = queryGet(
    PAYMENT_MODE_LIST_CONFIG.queryGet,
    PAYMENT_MODE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalPaymentMode[]));
  return forkJoin({
    businessPartnerOptions: businessPartnerOptions$,
    paymentModeOptions: paymentModeOptions$,
  });
};

export const paymentCollectionModeDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalPaymentCollectionMode | null;
    businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
    paymentModeOptions: BusinessPartnerPortalPaymentMode[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PAYMENT_COLLECTION_MODE_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalPaymentCollectionMode | null),
  );
  const businessPartnerOptions$ = queryGet(
    BUSINESS_PARTNER_LIST_CONFIG.queryGet,
    BUSINESS_PARTNER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalBusinessPartner[]));
  const paymentModeOptions$ = queryGet(
    PAYMENT_MODE_LIST_CONFIG.queryGet,
    PAYMENT_MODE_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalPaymentMode[]));
  return forkJoin({
    item: item$,
    businessPartnerOptions: businessPartnerOptions$,
    paymentModeOptions: paymentModeOptions$,
  });
};
