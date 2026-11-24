/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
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
import { type BusinessPartnerPortalPurchaseInvoicePosition } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getPurchaseInvoicePositionStandaloneColumns } from '../purchase-invoice-position.columns';
import { PURCHASE_INVOICE_POSITION_DETAIL_CONFIG } from './purchase-invoice-position.detail-config';
import { PURCHASE_INVOICE_POSITION_LIST_CONFIG } from './purchase-invoice-position.list-config';
export const purchaseInvoicePositionListResolver: ResolveFn<
  DataTableData<BusinessPartnerPortalPurchaseInvoicePosition>
> = () => {
  const { queryPagination, paginationKey } = PURCHASE_INVOICE_POSITION_LIST_CONFIG;
  const relations = getRelationsNode(getPurchaseInvoicePositionStandaloneColumns());
  return queryPaginate<BusinessPartnerPortalPurchaseInvoicePosition>(
    queryPagination,
    paginationKey,
    {
      query: {
        offset: 0,
        limit: DEFAULT_PAGE_SIZE,
        order: buildSortOrder([]),
        relations,
      },
      constraint: { relations: { customFieldValues: true } },
    },
  );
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
