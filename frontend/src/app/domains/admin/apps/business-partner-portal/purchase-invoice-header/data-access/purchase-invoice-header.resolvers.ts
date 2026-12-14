/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  CUSTOM_FIELD_COLUMN_PREFIX,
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
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPaymentMethod,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import { forkJoin, map, of } from 'rxjs';
import { POSITION_LIST_CONFIG } from '../../../fiscal/position/data-access';
import { LEGAL_ENTITY_LIST_CONFIG } from '../../legal-entity/data-access';
import { PAYMENT_METHOD_LIST_CONFIG } from '../../payment-method/data-access';
import { getPurchaseInvoiceHeaderStandaloneColumns } from '../purchase-invoice-header.columns';
import { PURCHASE_INVOICE_HEADER_DETAIL_CONFIG } from './purchase-invoice-header.detail-config';
import { PURCHASE_INVOICE_HEADER_LIST_CONFIG } from './purchase-invoice-header.list-config';
// #region customizations
// A purchase invoice is paid to the supplier: the selector only offers OUTGOING methods.
// The backend rejects any other direction on write.
export const OUTGOING_PAYMENT_METHOD_WHERE = { direction: { eq: 'OUTGOING' } } as const;
// #endregion
export const purchaseInvoiceHeaderListResolver: ResolveFn<{
  pagination: DataTableData<BusinessPartnerPortalPurchaseInvoiceHeader> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = PURCHASE_INVOICE_HEADER_LIST_CONFIG;
  const columns = getPurchaseInvoiceHeaderStandaloneColumns();
  const workingState = resolveListWorkingState(route, {
    tableId: 'businessPartnerPortal.purchaseInvoiceHeader.list',
    metadata: buildWorkingStateMetadata(columns, {
      defaultPageSize: DEFAULT_PAGE_SIZE,
      deferredColumnPrefixes: [CUSTOM_FIELD_COLUMN_PREFIX],
      deferSearch: true,
    }),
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
    : queryPaginate<BusinessPartnerPortalPurchaseInvoiceHeader>(queryPagination, paginationKey, {
        query,
        constraint: where
          ? { where, relations: { customFieldValues: true } }
          : { relations: { customFieldValues: true } },
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

// #region customizations
// Eager-load the relations (incl. supplierDocument) so the detail can render
// the linked document. Selecting the sub-fields in the GraphQL document is
// NOT enough: only `constraint.relations` makes the backend build the
// Drizzle `with`, otherwise `item.supplierDocument` comes back null.
// The state history, the trace and the decisions are one-to-many navigations the columns never declare, so
// they are added by hand; the history is read together with the states it moves between.
// Both carry the account that acted and, through it, the user whose name the timeline shows.
const author = { account: { relations: { user: true } } } as const;
export const purchaseInvoiceHeaderReviewRelations = () =>
  ({
    ...getRelationsNode(getPurchaseInvoiceHeaderStandaloneColumns()),
    // The supplier name lives in the tenant of the business partner.
    businessPartner: { relations: { tenant: true } },
    customFieldValues: true,
    // The review screen edits the lines and the breakdown: each line comes with its taxes and the
    // values of its custom fields.
    positions: { relations: { taxes: true, customFieldValues: true } },
    taxBreakdowns: true,
    stateHistories: { relations: { fromState: true, toState: true, ...author } },
    traces: { relations: author },
    // What the rules engine decided and why: one row per evaluation, read-only.
    decisions: { relations: { entity: true, ...author } },
  }) as const;
// #endregion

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
  // The relations are shared with the re-read the review screen does after a save.
  const relations = purchaseInvoiceHeaderReviewRelations();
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
