/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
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
  queryGet,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import {
  type BusinessPartnerPortalPurchaseInvoicePositionTax,
  type FiscalTax,
} from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { TAX_LIST_CONFIG } from '../../../fiscal/tax';
import { getPurchaseInvoicePositionTaxStandaloneColumns } from '../purchase-invoice-position-tax.columns';
import { PURCHASE_INVOICE_POSITION_TAX_DETAIL_CONFIG } from './purchase-invoice-position-tax.detail-config';
import { PURCHASE_INVOICE_POSITION_TAX_LIST_CONFIG } from './purchase-invoice-position-tax.list-config';
export const purchaseInvoicePositionTaxListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalPurchaseInvoicePositionTax> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = PURCHASE_INVOICE_POSITION_TAX_LIST_CONFIG;
  const columns = getPurchaseInvoicePositionTaxStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'businessPartnerPortal.purchaseInvoicePositionTax.list',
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
    : queryPaginate<BusinessPartnerPortalPurchaseInvoicePositionTax>(
        queryPagination,
        paginationKey,
        {
          query,
          constraint: where ? { where } : undefined,
        },
      );
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const purchaseInvoicePositionTaxNewResolver: ResolveFn<{
  taxOptions: FiscalTax[];
}> = () => {
  const taxOptions$ = queryGet(TAX_LIST_CONFIG.queryGet, TAX_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as FiscalTax[]));
  return forkJoin({ taxOptions: taxOptions$ });
};

export const purchaseInvoicePositionTaxDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalPurchaseInvoicePositionTax | null;
    taxOptions: FiscalTax[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PURCHASE_INVOICE_POSITION_TAX_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalPurchaseInvoicePositionTax | null),
  );
  const taxOptions$ = queryGet(TAX_LIST_CONFIG.queryGet, TAX_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as FiscalTax[]));
  return forkJoin({ item: item$, taxOptions: taxOptions$ });
};
