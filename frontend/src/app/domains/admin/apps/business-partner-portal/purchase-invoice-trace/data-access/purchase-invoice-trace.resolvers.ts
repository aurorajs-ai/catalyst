/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type BusinessPartnerPortalPurchaseInvoiceTrace } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getPurchaseInvoiceTraceStandaloneColumns } from '../purchase-invoice-trace.columns';
import { PURCHASE_INVOICE_TRACE_DETAIL_CONFIG } from './purchase-invoice-trace.detail-config';
import { PURCHASE_INVOICE_TRACE_LIST_CONFIG } from './purchase-invoice-trace.list-config';
export const purchaseInvoiceTraceListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalPurchaseInvoiceTrace>
> = () => {
  const { queryPagination, paginationKey } = PURCHASE_INVOICE_TRACE_LIST_CONFIG;
  const relations = getRelationsNode(getPurchaseInvoiceTraceStandaloneColumns());
  return queryPaginate<BusinessPartnerPortalPurchaseInvoiceTrace>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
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
