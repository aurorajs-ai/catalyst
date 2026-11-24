/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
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
  type BusinessPartnerPortalPurchaseInvoiceTaxBreakdown,
  type FiscalTax,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { TAX_LIST_CONFIG } from '../../../fiscal/tax';
import { getPurchaseInvoiceTaxBreakdownStandaloneColumns } from '../purchase-invoice-tax-breakdown.columns';
import { PURCHASE_INVOICE_TAX_BREAKDOWN_DETAIL_CONFIG } from './purchase-invoice-tax-breakdown.detail-config';
import { PURCHASE_INVOICE_TAX_BREAKDOWN_LIST_CONFIG } from './purchase-invoice-tax-breakdown.list-config';
export const purchaseInvoiceTaxBreakdownListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>;
}> = () => {
  const { queryPagination, paginationKey } = PURCHASE_INVOICE_TAX_BREAKDOWN_LIST_CONFIG;
  const relations = getRelationsNode(getPurchaseInvoiceTaxBreakdownStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown>(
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

export const purchaseInvoiceTaxBreakdownNewResolver: ResolveFn<{
  taxOptions: FiscalTax[];
}> = () => {
  const taxOptions$ = queryGet(TAX_LIST_CONFIG.queryGet, TAX_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as FiscalTax[]));
  return forkJoin({ taxOptions: taxOptions$ });
};

export const purchaseInvoiceTaxBreakdownDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalPurchaseInvoiceTaxBreakdown | null;
    taxOptions: FiscalTax[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PURCHASE_INVOICE_TAX_BREAKDOWN_DETAIL_CONFIG;
  const item$ = queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalPurchaseInvoiceTaxBreakdown | null),
  );
  const taxOptions$ = queryGet(TAX_LIST_CONFIG.queryGet, TAX_LIST_CONFIG.getKey, {
    query: { order: buildSortOrder([]) },
  }).pipe(map((rows) => rows as FiscalTax[]));
  return forkJoin({ item: item$, taxOptions: taxOptions$ });
};
