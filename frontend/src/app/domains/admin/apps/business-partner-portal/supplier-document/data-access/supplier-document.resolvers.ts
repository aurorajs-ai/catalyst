/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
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
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type BusinessPartnerPortalSupplierDocument,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { BUSINESS_PARTNER_LIST_CONFIG } from '../../business-partner';
import { LEGAL_ENTITY_LIST_CONFIG } from '../../legal-entity';
import { PURCHASE_INVOICE_HEADER_LIST_CONFIG } from '../../purchase-invoice-header';
import { getSupplierDocumentStandaloneColumns } from '../supplier-document.columns';
import { SUPPLIER_DOCUMENT_DETAIL_CONFIG } from './supplier-document.detail-config';
import { SUPPLIER_DOCUMENT_LIST_CONFIG } from './supplier-document.list-config';
export const supplierDocumentListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalSupplierDocument>;
  businessPartnerOptions: BusinessPartnerPortalBusinessPartner[];
  legalEntityOptions: BusinessPartnerPortalLegalEntity[];
  purchaseInvoiceHeaderOptions: BusinessPartnerPortalPurchaseInvoiceHeader[];
}> = () => {
  const { queryPagination, paginationKey } = SUPPLIER_DOCUMENT_LIST_CONFIG;
  const relations = getRelationsNode(getSupplierDocumentStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalSupplierDocument>(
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
  const businessPartnerOptions$ = queryGet(
    BUSINESS_PARTNER_LIST_CONFIG.queryGet,
    BUSINESS_PARTNER_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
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
    pagination: pagination$,
    businessPartnerOptions: businessPartnerOptions$,
    legalEntityOptions: legalEntityOptions$,
    purchaseInvoiceHeaderOptions: purchaseInvoiceHeaderOptions$,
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
    { query: { order: buildSortOrder([]) } },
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
    { query: { order: buildSortOrder([]) } },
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
