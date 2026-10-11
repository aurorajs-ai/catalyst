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
  queryGet,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import {
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPaymentMethod,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import { forkJoin, map } from 'rxjs';
import { POSITION_LIST_CONFIG } from '../../../fiscal/position';
import { LEGAL_ENTITY_LIST_CONFIG } from '../../legal-entity';
import { PAYMENT_METHOD_LIST_CONFIG } from '../../payment-method';
import { getPurchaseInvoiceHeaderStandaloneColumns } from '../purchase-invoice-header.columns';
import { PURCHASE_INVOICE_HEADER_DETAIL_CONFIG } from './purchase-invoice-header.detail-config';
import { PURCHASE_INVOICE_HEADER_LIST_CONFIG } from './purchase-invoice-header.list-config';
// #region customizations
// A purchase invoice is paid to the supplier: the selector only offers OUTGOING methods.
// The backend rejects any other direction on write.
export const OUTGOING_PAYMENT_METHOD_WHERE = { direction: { eq: 'OUTGOING' } } as const;
// #endregion
export const purchaseInvoiceHeaderListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalPurchaseInvoiceHeader>;
}> = () => {
  const { queryPagination, paginationKey } = PURCHASE_INVOICE_HEADER_LIST_CONFIG;
  const relations = getRelationsNode(getPurchaseInvoiceHeaderStandaloneColumns());
  const pagination$ = queryPaginate<BusinessPartnerPortalPurchaseInvoiceHeader>(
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
  return forkJoin({ pagination: pagination$ });
};

export const purchaseInvoiceHeaderNewResolver: ResolveFn<{
  legalEntityOptions: BusinessPartnerPortalLegalEntity[];
  fiscalPositionOptions: FiscalPosition[];
  paymentMethodOptions: BusinessPartnerPortalPaymentMethod[];
}> = () => {
  const legalEntityOptions$ = queryGet(
    LEGAL_ENTITY_LIST_CONFIG.queryGet,
    LEGAL_ENTITY_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalLegalEntity[]));
  const fiscalPositionOptions$ = queryGet(
    POSITION_LIST_CONFIG.queryGet,
    POSITION_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FiscalPosition[]));
  const paymentMethodOptions$ = queryGet(
    PAYMENT_METHOD_LIST_CONFIG.queryGet,
    PAYMENT_METHOD_LIST_CONFIG.getKey,
    // #region customizations
    { query: { where: OUTGOING_PAYMENT_METHOD_WHERE, order: buildSortOrder([]) } },
    // #endregion
  ).pipe(map((rows) => rows as BusinessPartnerPortalPaymentMethod[]));
  return forkJoin({
    legalEntityOptions: legalEntityOptions$,
    fiscalPositionOptions: fiscalPositionOptions$,
    paymentMethodOptions: paymentMethodOptions$,
  });
};

export const purchaseInvoiceHeaderDetailResolver: ResolveFn<
  {
    item: BusinessPartnerPortalPurchaseInvoiceHeader | null;
    legalEntityOptions: BusinessPartnerPortalLegalEntity[];
    fiscalPositionOptions: FiscalPosition[];
    paymentMethodOptions: BusinessPartnerPortalPaymentMethod[];
  } | null
> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PURCHASE_INVOICE_HEADER_DETAIL_CONFIG;
  // #region customizations
  // Eager-load the relations (incl. supplierDocument) so the detail can render
  // the linked document. Selecting the sub-fields in the GraphQL document is
  // NOT enough: only `constraint.relations` makes the backend build the
  // Drizzle `with`, otherwise `item.supplierDocument` comes back null.
  // The state history and the trace are one-to-many navigations the columns never declare, so
  // they are added by hand; the history is read together with the states it moves between.
  // Both carry the account that acted and, through it, the user whose name the timeline shows.
  const author = { account: { relations: { user: true } } } as const;
  const relations = {
    ...getRelationsNode(getPurchaseInvoiceHeaderStandaloneColumns()),
    customFieldValues: true,
    // The review screen edits the lines and the breakdown: each line comes with its taxes and the
    // values of its custom fields.
    positions: { relations: { taxes: true, customFieldValues: true } },
    taxBreakdowns: true,
    stateHistories: { relations: { fromState: true, toState: true, ...author } },
    traces: { relations: author },
  } as const;
  const item$ = queryFindById(queryObject, objectKey, id, { constraint: { relations } }).pipe(
    map((item) => (item ?? null) as BusinessPartnerPortalPurchaseInvoiceHeader | null),
  );
  // #endregion
  const legalEntityOptions$ = queryGet(
    LEGAL_ENTITY_LIST_CONFIG.queryGet,
    LEGAL_ENTITY_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as BusinessPartnerPortalLegalEntity[]));
  const fiscalPositionOptions$ = queryGet(
    POSITION_LIST_CONFIG.queryGet,
    POSITION_LIST_CONFIG.getKey,
    { query: { order: buildSortOrder([]) } },
  ).pipe(map((rows) => rows as FiscalPosition[]));
  const paymentMethodOptions$ = queryGet(
    PAYMENT_METHOD_LIST_CONFIG.queryGet,
    PAYMENT_METHOD_LIST_CONFIG.getKey,
    // #region customizations
    { query: { where: OUTGOING_PAYMENT_METHOD_WHERE, order: buildSortOrder([]) } },
    // #endregion
  ).pipe(map((rows) => rows as BusinessPartnerPortalPaymentMethod[]));
  return forkJoin({
    item: item$,
    legalEntityOptions: legalEntityOptions$,
    fiscalPositionOptions: fiscalPositionOptions$,
    paymentMethodOptions: paymentMethodOptions$,
  });
};
