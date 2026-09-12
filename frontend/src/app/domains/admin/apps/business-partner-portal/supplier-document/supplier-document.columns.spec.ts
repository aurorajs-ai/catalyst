/**
 * TDD spec for T-17 — the blank Tenant column on
 * `/business-partner-portal/supplier-document`.
 *
 * Measured cause (see T-17 report): the single row in the dev DB has a
 * NON-NULL `tenantId` that does not match any `iam_tenant.id` — a dangling
 * cross-BC reference left by an earlier smoke test (`avoidConstraint: true`
 * means Postgres never enforced the FK). The backend wire path is correct —
 * `getRelationsNode` DOES request `{ tenant: true, businessPartner: true,
 * purchaseInvoiceHeader: true }`, and `DrizzleCriteria.translate()` DOES
 * carry it into the RQB `with` clause (see the backend regression test next
 * to `business-partner-portal-paginate-supplier-documents.handler.ts`). A
 * relation that resolves to `null` legitimately produces `row.tenant?.name
 * ?? ''`, and the OLD cell (`` `${info.getValue<string>() ?? ''}` ``) rendered
 * that as an indistinguishable blank cell — the AC #2 violation.
 *
 * `businessPartnerId` on that same row is ALSO a dangling reference (measured
 * with `pnpm db:query`), so the identical defect shape hits the
 * `businessPartner.tin` column today, not just `tenant.name` —
 * `purchaseInvoiceHeader.invoiceNumber` resolves fine on this row and is
 * covered here only for consistency of the fix, not because it currently
 * manifests.
 *
 * Tests the `cell` function of each relation column directly — no Angular
 * TestBed needed, the fallback logic is a pure function of the computed
 * cell value (mirrors `key-value.columns.spec.ts`).
 */
import { getSupplierDocumentStandaloneColumns } from './supplier-document.columns';

const EMPTY_RELATION_PLACEHOLDER = '—';

/** Minimal CellContext mock — only `getValue` is read by these cell functions. */
const makeInfo = (value: string) => ({
  getValue: <T = unknown>() => value as T,
});

describe('getSupplierDocumentStandaloneColumns — relation column cells (empty-relation fallback)', () => {
  const columns = getSupplierDocumentStandaloneColumns();

  const relationColumnIds = [
    'tenant.name',
    'businessPartner.tin',
    'purchaseInvoiceHeader.invoiceNumber',
  ] as const;

  it.each(relationColumnIds)('%s column exists in the column definitions', (id) => {
    expect(columns.find((c) => c.id === id)).toBeDefined();
  });

  it.each(relationColumnIds)(
    "renders the placeholder for %s when the relation did not resolve (accessorFn default `''`)",
    (id) => {
      const column = columns.find((c) => c.id === id)!;
      const cellFn = column.cell as (info: ReturnType<typeof makeInfo>) => string;

      expect(cellFn(makeInfo(''))).toBe(EMPTY_RELATION_PLACEHOLDER);
    },
  );

  it.each(relationColumnIds)('renders the real value for %s when the relation resolved', (id) => {
    const column = columns.find((c) => c.id === id)!;
    const cellFn = column.cell as (info: ReturnType<typeof makeInfo>) => string;

    expect(cellFn(makeInfo('Acme Corp'))).toBe('Acme Corp');
  });
});
