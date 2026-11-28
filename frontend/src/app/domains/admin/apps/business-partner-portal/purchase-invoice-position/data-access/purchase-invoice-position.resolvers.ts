/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  CUSTOM_FIELD_COLUMN_PREFIX,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  getSearchableColumnIds,
  queryFindById,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type BusinessPartnerPortalPurchaseInvoicePosition } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getPurchaseInvoicePositionStandaloneColumns } from '../purchase-invoice-position.columns';
import { PURCHASE_INVOICE_POSITION_DETAIL_CONFIG } from './purchase-invoice-position.detail-config';
import { PURCHASE_INVOICE_POSITION_LIST_CONFIG } from './purchase-invoice-position.list-config';
export const purchaseInvoicePositionListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalPurchaseInvoicePosition> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = PURCHASE_INVOICE_POSITION_LIST_CONFIG;
  const columns = getPurchaseInvoicePositionStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'businessPartnerPortal.purchaseInvoicePosition.list',
    metadata: buildWorkingStateMetadata(columns, {
      defaultPageSize: DEFAULT_PAGE_SIZE,
      deferredColumnPrefixes: [CUSTOM_FIELD_COLUMN_PREFIX],
      deferSearch: true,
    }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter ? toColumnFilters(state.filter, []) : []);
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
    : queryPaginate<BusinessPartnerPortalPurchaseInvoicePosition>(queryPagination, paginationKey, {
        query,
        constraint: where
          ? { where, relations: { customFieldValues: true } }
          : { relations: { customFieldValues: true } },
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const purchaseInvoicePositionNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const purchaseInvoicePositionDetailResolver: ResolveFn<
  BusinessPartnerPortalPurchaseInvoicePosition | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PURCHASE_INVOICE_POSITION_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id, {
    constraint: { relations: { customFieldValues: true } },
  }).pipe(map((item) => (item ?? null) as BusinessPartnerPortalPurchaseInvoicePosition | null));
};
