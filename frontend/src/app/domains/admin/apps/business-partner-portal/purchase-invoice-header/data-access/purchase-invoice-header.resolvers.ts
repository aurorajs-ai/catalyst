/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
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
import { type BusinessPartnerPortalPurchaseInvoiceHeader } from '@src/src/app/aurora.types';
import { getPurchaseInvoiceHeaderStandaloneColumns } from '../purchase-invoice-header.columns';
import { PURCHASE_INVOICE_HEADER_DETAIL_CONFIG } from './purchase-invoice-header.detail-config';
import { PURCHASE_INVOICE_HEADER_LIST_CONFIG } from './purchase-invoice-header.list-config';
export const purchaseInvoiceHeaderListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalPurchaseInvoiceHeader>
> = () => {
  const { queryPagination, paginationKey, fields } = PURCHASE_INVOICE_HEADER_LIST_CONFIG;
  const relations = getRelationsNode(getPurchaseInvoiceHeaderStandaloneColumns());
  return queryPaginate<BusinessPartnerPortalPurchaseInvoiceHeader>(
    queryPagination,
    paginationKey,
    fields,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
    },
  );
};

export const purchaseInvoiceHeaderNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const purchaseInvoiceHeaderDetailResolver: ResolveFn<
  BusinessPartnerPortalPurchaseInvoiceHeader | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = PURCHASE_INVOICE_HEADER_DETAIL_CONFIG;
  // #region customizations
  // Eager-load relations (incl. supplierDocument) so the detail can render the
  // linked document. GraphQL sub-field selection alone does NOT trigger the
  // backend Drizzle `with`; the constraint.relations node is required.
  const relations = getRelationsNode(getPurchaseInvoiceHeaderStandaloneColumns());
  return queryFindById<BusinessPartnerPortalPurchaseInvoiceHeader>(queryObject, objectKey, id, fields, {
    constraint: { relations },
  });
  // #endregion
};
