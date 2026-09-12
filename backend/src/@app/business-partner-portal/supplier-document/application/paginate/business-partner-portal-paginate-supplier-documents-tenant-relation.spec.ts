// T-17 — measures hypothesis 3 (frontend/backend wire path) for the blank
// Tenant column on `/business-partner-portal/supplier-document`.
//
// The frontend list resolver (`supplier-document.resolvers.ts`) builds the
// paginate `relations` block with `getRelationsNode(getSupplierDocumentStandaloneColumns())`.
// The Tenant column in `supplier-document.columns.ts` declares
// `relation: { association: 'tenant' }` with no nested `include`, so
// `getRelationsNode` produces the LEAF form `{ tenant: true, businessPartner: true,
// purchaseInvoiceHeader: true }` (verified by reading both files — not re-derived
// from memory, per `catalyst-data-table-management`'s `getRelationsNode` contract).
//
// This test feeds that EXACT relations block into the REAL (unmocked)
// `DrizzleCriteria.translate()` — the same translator
// `BusinessPartnerPortalDrizzleSupplierDocumentRepository` uses via
// `DrizzleCatalystRepository` — and asserts the resulting RQB `with` clause
// still carries `tenant`. No live Postgres involved: `translate()` is a pure
// DSL-to-RQB-shape function (see `drizzle.criteria.spec.ts` for the same
// no-DB pattern upstream).
//
// If this assertion ever goes red, the wire path (not the data) has regressed
// — the frontend, the resolvers, or `DrizzleCriteria` stopped agreeing on the
// `tenant` relation name. That is a DIFFERENT failure from the one measured in
// T-17: DB reads (`pnpm db:query`) showed the single existing row's
// `tenant_id` is NOT NULL but does not match any `iam_tenant.id` — a dangling
// cross-BC reference (`avoidConstraint: true` on this relationship means
// Postgres never enforced it). The blank cell is `tenant: null` returned
// HONESTLY for a row whose foreign key points nowhere, not a dropped
// `relations` request.
import { DrizzleCriteria } from '@aurorajs.dev/core-back';

describe('BusinessPartnerPortalSupplierDocument paginate — tenant relation wire path', () => {
  it('translates the exact relations block the frontend list sends into an RQB `with` that requests tenant', () => {
    const criteria = new DrizzleCriteria();

    // Mirrors `getRelationsNode(getSupplierDocumentStandaloneColumns())`'s
    // output: three leaf (non-nested) relation columns.
    const translation = criteria.translate({
      relations: { tenant: true, businessPartner: true, purchaseInvoiceHeader: true },
    });

    expect(translation.with).toEqual({
      tenant: true,
      businessPartner: true,
      purchaseInvoiceHeader: true,
    });
  });
});
