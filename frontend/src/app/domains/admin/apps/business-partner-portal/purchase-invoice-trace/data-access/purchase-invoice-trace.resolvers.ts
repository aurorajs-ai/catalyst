/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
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
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import { type BusinessPartnerPortalPurchaseInvoiceTrace } from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { getPurchaseInvoiceTraceStandaloneColumns } from '../purchase-invoice-trace.columns';
import { PURCHASE_INVOICE_TRACE_DETAIL_CONFIG } from './purchase-invoice-trace.detail-config';
import { PURCHASE_INVOICE_TRACE_LIST_CONFIG } from './purchase-invoice-trace.list-config';
export const purchaseInvoiceTraceListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalPurchaseInvoiceTrace> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = PURCHASE_INVOICE_TRACE_LIST_CONFIG;
  const columns = getPurchaseInvoiceTraceStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'businessPartnerPortal.purchaseInvoiceTrace.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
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
    : queryPaginate<BusinessPartnerPortalPurchaseInvoiceTrace>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const purchaseInvoiceTraceNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const purchaseInvoiceTraceDetailResolver: ResolveFn<
  BusinessPartnerPortalPurchaseInvoiceTrace | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PURCHASE_INVOICE_TRACE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalPurchaseInvoiceTrace | null),
  );
};
