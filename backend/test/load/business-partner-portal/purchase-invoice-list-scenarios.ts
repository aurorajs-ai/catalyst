/**
 * The queries the purchase invoice list of the frontend sends, reproduced as data.
 *
 * Source of truth, mirrored here by hand (a change there must be mirrored here, or the measurement
 * stops describing what users do):
 * - document: `frontend/.../purchase-invoice-header/data-access/purchase-invoice-header.graphql.ts`
 * - columns, relations, searchable ids: `.../purchase-invoice-header.columns.ts` and
 *   `.../features/purchase-invoice-header-list.component.ts`
 * - where/order/constraint building: `frontend/src/@aurora/composables/presets/use-paginated-data-table.ts`
 *   with `build-search-where.ts`, `build-filter-where.ts`, `build-sort-order.ts`, `nested-column.ts`
 *
 * Not reproduced: the search clauses of custom-field columns, which exist only when the installation
 * defines searchable custom fields.
 */

export const PAGINATE_PURCHASE_INVOICE_HEADERS_QUERY = `
  query BusinessPartnerPortalPaginatePurchaseInvoiceHeaders(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginatePurchaseInvoiceHeaders(
      query: $query
      constraint: $constraint
    ) {
      total
      rows
      count
    }
  }
`;

/** `getRelationsNode(baseColumns)` plus the `customFieldValues` the list component adds. */
export const PURCHASE_INVOICE_LIST_RELATIONS = {
  state: { relations: { category: true } },
  businessPartner: { relations: { tenant: true } },
  legalEntity: true,
  fiscalPosition: true,
  paymentMethod: true,
  supplierDocument: true,
  customFieldValues: true,
} as const;

/** `getSearchableColumnIds(baseColumns)`: every column declared `searchable: true`, in order. */
export const PURCHASE_INVOICE_SEARCH_COLUMN_IDS = [
  'invoiceNumber',
  'state.name',
  'supplierInvoiceNumber',
  'originalSupplierInvoiceNumber',
  'externalId',
  'businessPartner.tenant.name',
  'legalEntity.name',
  'fiscalPosition.name',
  'supplierLegalName',
  'supplierTin',
  'supplierAddressLine1',
  'supplierAddressLine2',
  'supplierCity',
  'supplierPostalCode',
  'supplierProvince',
  'supplierCountryCode',
  'legalEntityLegalName',
  'legalEntityTin',
  'currencyCode',
  'paymentMethodLabel',
  'paymentMethod.name',
  'notes',
  'approvalNotes',
  'supplierDocument.documentNumber',
] as const;

const PAGE_SIZE = 10;

export type WhereNode = Record<string, unknown>;

export interface ListQueryStatement {
  where: WhereNode | undefined;
  order?: Array<{ field: string; dir: 'asc' | 'desc' }>;
  offset?: number;
  limit?: number;
  relations: typeof PURCHASE_INVOICE_LIST_RELATIONS;
}

export interface ListScenario {
  name: string;
  variables: { query: ListQueryStatement; constraint: ListQueryStatement | undefined };
}

export interface ListScenarioInputs {
  /** Name of the state to filter by. */
  stateName: string;
  legalEntityName: string;
  /** Rows in the table: positions the deep page on its last page. */
  total: number;
  searchTerm: string;
}

/** `nestWhereCondition`: `a.b.c` becomes `{ a: { b: { c: leaf } } }`. */
function nest(columnId: string, leaf: Record<string, unknown>): WhereNode {
  return columnId
    .split('.')
    .reverse()
    .reduce<Record<string, unknown>>((node, segment) => ({ [segment]: node }), leaf);
}

function scenario(name: string, where: WhereNode | undefined, offset = 0): ListScenario {
  const relations = PURCHASE_INVOICE_LIST_RELATIONS;

  return {
    name,
    variables: {
      query: {
        where,
        order: [{ field: 'rowId', dir: 'desc' }],
        offset,
        limit: PAGE_SIZE,
        relations,
      },
      // The preset mirrors where+relations so the total reflects the filtered count.
      constraint: { where, relations },
    },
  };
}

export function buildListScenarios(inputs: ListScenarioInputs): ListScenario[] {
  const { stateName, legalEntityName, total, searchTerm } = inputs;

  return [
    scenario('default page', undefined),
    scenario('filter by state', nest('state.name', { eq: stateName })),
    scenario('filter by legal entity', nest('legalEntity.name', { eq: legalEntityName })),
    scenario('invoice date range', {
      and: [nest('invoiceDate', { gt: '2026-01-01' }), nest('invoiceDate', { lt: '2026-03-01' })],
    }),
    scenario('amount range', {
      and: [nest('totalAmount', { gt: '1000' }), nest('totalAmount', { lt: '5000' })],
    }),
    scenario('free-text search', {
      or: PURCHASE_INVOICE_SEARCH_COLUMN_IDS.map((columnId) =>
        nest(columnId, { iLike: `%${searchTerm}%` }),
      ),
    }),
    scenario('deep page', undefined, Math.max(0, total - PAGE_SIZE)),
  ];
}
