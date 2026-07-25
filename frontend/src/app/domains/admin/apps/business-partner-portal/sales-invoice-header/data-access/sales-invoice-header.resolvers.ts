/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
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
import { type BusinessPartnerPortalSalesInvoiceHeader } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getSalesInvoiceHeaderStandaloneColumns } from '../sales-invoice-header.columns';
import { SALES_INVOICE_HEADER_DETAIL_CONFIG } from './sales-invoice-header.detail-config';
import { SALES_INVOICE_HEADER_LIST_CONFIG } from './sales-invoice-header.list-config';
export const salesInvoiceHeaderListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalSalesInvoiceHeader>
> = () => {
  const { queryPagination, paginationKey } = SALES_INVOICE_HEADER_LIST_CONFIG;
  const relations = getRelationsNode(getSalesInvoiceHeaderStandaloneColumns());
  return queryPaginate<BusinessPartnerPortalSalesInvoiceHeader>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
  });
};

export const salesInvoiceHeaderNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const salesInvoiceHeaderDetailResolver: ResolveFn<
  BusinessPartnerPortalSalesInvoiceHeader | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = SALES_INVOICE_HEADER_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalSalesInvoiceHeader | null),
  );
};
