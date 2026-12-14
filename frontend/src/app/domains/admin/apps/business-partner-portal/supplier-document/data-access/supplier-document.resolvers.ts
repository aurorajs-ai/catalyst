/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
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
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type BusinessPartnerPortalSupplierDocument,
} from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../../business-partner/data-access';
import { LEGAL_ENTITY_LIST_CONFIG } from '../../legal-entity/data-access';
import { PURCHASE_INVOICE_HEADER_LIST_CONFIG } from '../../purchase-invoice-header/data-access';
import { getSupplierDocumentStandaloneColumns } from '../supplier-document.columns';
import { SUPPLIER_DOCUMENT_DETAIL_CONFIG } from './supplier-document.detail-config';
import { SUPPLIER_DOCUMENT_LIST_CONFIG } from './supplier-document.list-config';
export const supplierDocumentListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalSupplierDocument> | undefined;
  workingState: ResolvedWorkingState;
  legalEntityOptions: BusinessPartnerPortalLegalEntity[];
}> = (route) => {
  const { queryPagination, paginationKey } = SUPPLIER_DOCUMENT_LIST_CONFIG;
  const columns = getSupplierDocumentStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'businessPartnerPortal.supplierDocument.list',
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
    : queryPaginate<BusinessPartnerPortalSupplierDocument>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  // The list's upload dialog picks a legal entity from these options (custom code in the list).
  const legalEntityOptions$ = queryGet(
    LEGAL_ENTITY_LIST_CONFIG.queryGet,
    LEGAL_ENTITY_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalLegalEntity[]));
  return forkJoin({
    pagination: pagination$,
    workingState: of(workingState),
    legalEntityOptions: legalEntityOptions$,
  });
};

export const supplierDocumentNewResolver: ResolveFn<{
  businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
  legalEntityOptions: BusinessPartnerPortalLegalEntity[];
  purchaseInvoiceHeaderOptions: BusinessPartnerPortalPurchaseInvoiceHeader[];
}> = () => {
  const businessPartnerOptions$ = queryGet(
    BUSINESS_PARTNER_LIST_CONFIG.queryGet,
    BUSINESS_PARTNER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]), relations: { tenant: true } } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalBusinessPartner[]));
  const legalEntityOptions$ = queryGet(
    LEGAL_ENTITY_LIST_CONFIG.queryGet,
    LEGAL_ENTITY_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalLegalEntity[]));
  const purchaseInvoiceHeaderOptions$ = queryGet(
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.queryGet,
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalPurchaseInvoiceHeader[]));
  return forkJoin({
    businessPartnerOptions: businessPartnerOptions$,
    legalEntityOptions: legalEntityOptions$,
    purchaseInvoiceHeaderOptions: purchaseInvoiceHeaderOptions$,
  });
};

export const supplierDocumentDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalSupplierDocument | null;
    businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
    legalEntityOptions: BusinessPartnerPortalLegalEntity[];
    purchaseInvoiceHeaderOptions: BusinessPartnerPortalPurchaseInvoiceHeader[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = SUPPLIER_DOCUMENT_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalSupplierDocument | null),
  );
  const businessPartnerOptions$ = queryGet(
    BUSINESS_PARTNER_LIST_CONFIG.queryGet,
    BUSINESS_PARTNER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]), relations: { tenant: true } } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalBusinessPartner[]));
  const legalEntityOptions$ = queryGet(
    LEGAL_ENTITY_LIST_CONFIG.queryGet,
    LEGAL_ENTITY_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalLegalEntity[]));
  const purchaseInvoiceHeaderOptions$ = queryGet(
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.queryGet,
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalPurchaseInvoiceHeader[]));
  return forkJoin({
    item: item$,
    businessPartnerOptions: businessPartnerOptions$,
    legalEntityOptions: legalEntityOptions$,
    purchaseInvoiceHeaderOptions: purchaseInvoiceHeaderOptions$,
  });
};
