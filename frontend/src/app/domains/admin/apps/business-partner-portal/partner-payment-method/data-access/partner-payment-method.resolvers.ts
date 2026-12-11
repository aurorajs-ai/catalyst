/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { inject, Injector, runInInjectionContext } from '@angular/core';
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  getSearchableColumnIds,
  queryFindById,
  queryGet,
  queryPaginate,
  resolveListWorkingState,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalPartnerPaymentMethod,
  type BusinessPartnerPortalPaymentMethod,
} from '@src/src/app/aurora.types';
import { forkJoin, map, of, switchMap, type Observable } from 'rxjs';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../../business-partner/data-access';
import { PAYMENT_METHOD_LIST_CONFIG } from '../../payment-method/data-access';
import { getPartnerPaymentMethodStandaloneColumns } from '../partner-payment-method.columns';
import { PARTNER_PAYMENT_METHOD_DETAIL_CONFIG } from './partner-payment-method.detail-config';
import { PARTNER_PAYMENT_METHOD_LIST_CONFIG } from './partner-payment-method.list-config';

/* A linked value of the record carries only its target's own fields, and the label of these targets
   also reads a relation of theirs: reload them from the target by id with it. The dialog edit of
   the list reads the record through it too. */
export function withPartnerPaymentMethodLinkedLabels(
  injector: Injector,
  item: BusinessPartnerPortalPartnerPaymentMethod | null,
  keys: readonly 'businessPartner'[] = ['businessPartner'],
): Observable<BusinessPartnerPortalPartnerPaymentMethod | null> {
  if (!item) return of(item);
  const businessPartnerIds =
    keys.includes('businessPartner') && item.businessPartner ? [item.businessPartner.id] : [];
  return runInInjectionContext(injector, () =>
    forkJoin({
      businessPartner:
        businessPartnerIds.length > 0
          ? queryPaginate<BusinessPartnerPortalBusinessPartner>(
              BUSINESS_PARTNER_LIST_CONFIG.queryPagination,
              BUSINESS_PARTNER_LIST_CONFIG.paginationKey,
              {
                query: {
                  where: { id: { in: businessPartnerIds } },
                  relations: { tenant: true },
                  limit: businessPartnerIds.length,
                },
              },
            ).pipe(map((d) => d.rows))
          : of([]),
    }),
  ).pipe(
    map((linked) => ({
      ...item,
      businessPartner:
        linked.businessPartner.find((row) => row.id === item.businessPartner?.id) ??
        item.businessPartner,
    })),
  );
}

export const partnerPaymentMethodListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalPartnerPaymentMethod> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = PARTNER_PAYMENT_METHOD_LIST_CONFIG;
  const columns = getPartnerPaymentMethodStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'businessPartnerPortal.partnerPaymentMethod.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter, columns);
  const where =
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere);
  const relations = getRelationsNode(columns);
  const query = {
    offset: state.page * state.size,
    limit: state.size,
    order: buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : []),
    where,
    relations,
  };
  /* A filter on a late column (custom field), or a search in a module that declares them, waits for the
     component: it fetches once the catalog loads. */
  const pagination$ = workingState.skipFetch
    ? of(undefined)
    : queryPaginate<BusinessPartnerPortalPartnerPaymentMethod>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const partnerPaymentMethodNewResolver: ResolveFn<{
  businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
  paymentMethodOptions: BusinessPartnerPortalPaymentMethod[];
}> = () => {
  const businessPartnerOptions$ = queryPaginate<BusinessPartnerPortalBusinessPartner>(
    BUSINESS_PARTNER_LIST_CONFIG.queryPagination,
    BUSINESS_PARTNER_LIST_CONFIG.paginationKey,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations: { tenant: true },
      },
    },
  ).pipe(map((d) => d.rows));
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
  const injector = inject(Injector);
  const item$ = queryFindById(queryObject, objectKey, id, {
    constraint: { relations: { businessPartner: true } },
  }).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalPartnerPaymentMethod | null),
    switchMap((item) => withPartnerPaymentMethodLinkedLabels(injector, item)),
  );
  const businessPartnerOptions$ = queryPaginate<BusinessPartnerPortalBusinessPartner>(
    BUSINESS_PARTNER_LIST_CONFIG.queryPagination,
    BUSINESS_PARTNER_LIST_CONFIG.paginationKey,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations: { tenant: true },
      },
    },
  ).pipe(map((d) => d.rows));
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
