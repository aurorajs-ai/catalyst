/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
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
import { type BusinessPartnerPortalSalesInvoicePosition } from '@src/src/app/aurora.types';
import { getSalesInvoicePositionStandaloneColumns } from '../sales-invoice-position.columns';
import { SALES_INVOICE_POSITION_DETAIL_CONFIG } from './sales-invoice-position.detail-config';
import { SALES_INVOICE_POSITION_LIST_CONFIG } from './sales-invoice-position.list-config';
export const salesInvoicePositionListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalSalesInvoicePosition>
> = () => {
  const { queryPagination, paginationKey, fields } = SALES_INVOICE_POSITION_LIST_CONFIG;
  const relations = getRelationsNode(getSalesInvoicePositionStandaloneColumns());
  return queryPaginate<BusinessPartnerPortalSalesInvoicePosition>(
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

export const salesInvoicePositionNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const salesInvoicePositionDetailResolver: ResolveFn<
  BusinessPartnerPortalSalesInvoicePosition | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = SALES_INVOICE_POSITION_DETAIL_CONFIG;
  return queryFindById<BusinessPartnerPortalSalesInvoicePosition>(
    queryObject,
    objectKey,
    id,
    fields,
  );
};
