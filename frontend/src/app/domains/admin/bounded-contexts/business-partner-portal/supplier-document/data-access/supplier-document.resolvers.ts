/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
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
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type BusinessPartnerPortalSupplierDocument,
} from '@src/src/app/aurora.types';
import { forkJoin } from 'rxjs';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../../business-partner';
import { PURCHASE_INVOICE_HEADER_LIST_CONFIG } from '../../purchase-invoice-header';
import { getSupplierDocumentStandaloneColumns } from '../supplier-document.columns';
import { SUPPLIER_DOCUMENT_DETAIL_CONFIG } from './supplier-document.detail-config';
import { SUPPLIER_DOCUMENT_LIST_CONFIG } from './supplier-document.list-config';
export const supplierDocumentListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalSupplierDocument>;
  businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
  purchaseInvoiceHeaderOptions: BusinessPartnerPortalPurchaseInvoiceHeader[];
}> = () => {
  const { queryPagination, paginationKey, fields } = SUPPLIER_DOCUMENT_LIST_CONFIG;
  const relations = getRelationsNode(getSupplierDocumentStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalSupplierDocument>(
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
  const businessPartnerOptions$ = queryGet<BusinessPartnerPortalBusinessPartner>(
    BUSINESS_PARTNER_LIST_CONFIG.queryGet,
    BUSINESS_PARTNER_LIST_CONFIG.getKey,
    BUSINESS_PARTNER_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const purchaseInvoiceHeaderOptions$ = queryGet<BusinessPartnerPortalPurchaseInvoiceHeader>(
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.queryGet,
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.getKey,
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    pagination: pagination$,
    businessPartnerOptions: businessPartnerOptions$,
    purchaseInvoiceHeaderOptions: purchaseInvoiceHeaderOptions$,
  });
};

export const supplierDocumentNewResolver: ResolveFn<{
  businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
  purchaseInvoiceHeaderOptions: BusinessPartnerPortalPurchaseInvoiceHeader[];
}> = () => {
  const businessPartnerOptions$ = queryGet<BusinessPartnerPortalBusinessPartner>(
    BUSINESS_PARTNER_LIST_CONFIG.queryGet,
    BUSINESS_PARTNER_LIST_CONFIG.getKey,
    BUSINESS_PARTNER_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const purchaseInvoiceHeaderOptions$ = queryGet<BusinessPartnerPortalPurchaseInvoiceHeader>(
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.queryGet,
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.getKey,
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    businessPartnerOptions: businessPartnerOptions$,
    purchaseInvoiceHeaderOptions: purchaseInvoiceHeaderOptions$,
  });
};

export const supplierDocumentDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalSupplierDocument | null;
    businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
    purchaseInvoiceHeaderOptions: BusinessPartnerPortalPurchaseInvoiceHeader[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey, fields } = SUPPLIER_DOCUMENT_DETAIL_CONFIG;
  const item$ = queryFindById<BusinessPartnerPortalSupplierDocument>(
    queryObject,
    objectKey,
    id,
    fields,
  );
  const businessPartnerOptions$ = queryGet<BusinessPartnerPortalBusinessPartner>(
    BUSINESS_PARTNER_LIST_CONFIG.queryGet,
    BUSINESS_PARTNER_LIST_CONFIG.getKey,
    BUSINESS_PARTNER_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  const purchaseInvoiceHeaderOptions$ = queryGet<BusinessPartnerPortalPurchaseInvoiceHeader>(
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.queryGet,
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.getKey,
    PURCHASE_INVOICE_HEADER_LIST_CONFIG.fields,
    { query: { order: buildSortOrder([]) } },
  );
  return forkJoin({
    item: item$,
    businessPartnerOptions: businessPartnerOptions$,
    purchaseInvoiceHeaderOptions: purchaseInvoiceHeaderOptions$,
  });
};
