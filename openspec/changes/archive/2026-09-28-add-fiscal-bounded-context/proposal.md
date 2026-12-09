## Why

The ACME supplier portal (PRD F6) must translate the taxes read from a supplier invoice into the SAP tax
codes the invoice is posted with, and today no aggregate models a tax: `purchase-invoice-header` only
carries a flat `taxAmount`. The fiscal catalog (taxes, tax groups, fiscal positions) has its own
language, owner and rate of change, so it becomes its own bounded context `fiscal` instead of growing
`business-partner-portal` (the earlier attempt, closed PR #339, preserved in tag
`backup/T-124-bpp-catalog`).

Deliberate YAGNI trade-off, accepted by the owner: no second consumer of the catalog exists yet. The BC
is created now anyway because the catalog has not shipped (ACME is not deployed, T-160): splitting it
out later would cost a table-rename migration and a permission rename in every deployed database, while
doing it now costs nothing beyond the new BC wiring.

## What Changes

- New bounded context `fiscal` (Backlog task T-124), declared in `blueprint/fiscal/` and generated with
  `catalyst generate` (backend + frontend):
  - `fiscal/tax-group` → `FiscalTaxGroup` (`fiscal_tax_group`): master of tax groups (IVA, IVA_RE,
    IGIC, IPSI, IRPF, OTHER…) that sections the invoice-line tax selector.
  - `fiscal/tax` → `FiscalTax` (`fiscal_tax`): SAP-mapped tax (`externalId` = SAP tax code), unique
    `code`, `name`, positive `percentage` (5,2), required `taxGroupId`, `category` (the 14 functional
    categories of FacturaDirecta), `scope` (`PURCHASES` | `SALES`, one side per tax as SAP's MWART in
    T007A), required `countryId` → `common/country` (cross-BC), an optional `administrativeAreaLevel1Id`
    → `common/administrative-area-level-1` (cross-BC) for taxes that apply only in part of a country
    (IGIC in Canarias, IPSI in Ceuta and Melilla, regional VAT in Madeira and Azores — these territories
    share their country's ISO code with the mainland, so the country alone cannot tell them apart),
    `isActive`. The matching rule that uses the territory (region of the receiving legal entity first,
    country otherwise) belongs to T-148, out of scope here.
  - `fiscal/position` → `FiscalPosition` (`fiscal_position`): the fiscal relation between the company
    and the other party of an invoice (FacturaDirecta `fiscalPosition`).
  - Pivot `fiscal/tax-position` → `FiscalTaxPosition` (`fiscal_tax_position`), declared on the tax as
    the m2m field `positions`: the fiscal positions each tax is eligible for.
- **No `deductible` field** anywhere: the supplier invoice does not state deductibility and SAP
  accounting decides it. Deliberate deviation from PRD F6/F10 and from T-124 AC #1.
- **BREAKING (unreleased)**: module `business-partner-portal/operation-type` (merged by T-123) is
  retired by hand — YAML, locks, backend and frontend trees, BC wiring, registries, i18n, CONTEXT.md
  row — and its table `business_partner_portal_operation_type` is dropped. `fiscal/position` replaces
  it. Measured 0 rows in the dev database; ACME is not deployed.
- One drizzle migration: DROP `business_partner_portal_operation_type`, CREATE the four `fiscal_*`
  tables.
- Hand-written docs: new `blueprint/fiscal/CONTEXT.md`; `blueprint/business-partner-portal/CONTEXT.md` loses
  the operation-type row and records the planned dependency on `fiscal`.
- Known deploy note, no cleanup code: the 6 permissions `businessPartnerPortal.operationType.*` stay
  orphaned in databases that already ran the seed (the seeder only upserts by name; permission-to-role
  assignment is manual).

Out of scope (each wires its own relation to the catalog later): T-125 (invoice header → fiscal
position), T-126 (invoice-line tax child table, nullable FK to `fiscal/tax`), T-127 (tax breakdown,
nullable FK), T-148 (matching rules — will CALL the catalog, so it needs a port under
`@bridges/fiscal/` per HR-BRIDGES-002), T-169 (initial ACME data), T-210 (default purchases fiscal
position on the business partner), T-211 (legal-entity tax validation settings), the `.eta` fix for
the unguarded `itemLabelOf` on nullable display fields, and any sales-side behavior.

Architectural Artifact Gate: a new bounded context is an architectural artifact. The owner took the
decision explicitly (T-124 re-plan, after closing PR #339); `blueprint/fiscal/CONTEXT.md` documents what
belongs in it for future executions.

## Capabilities

### New Capabilities
- `fiscal-modules`: the `fiscal` bounded context — its four generated modules (tax group, tax,
  fiscal position, tax–position pivot), their schema contract, BC wiring, permissions, navigation and
  i18n, and the retirement of `business-partner-portal/operation-type` it supersedes.

### Modified Capabilities
None. `business-partner-portal-modules` never specified `operation-type` (its requirements cover the
original 9 aggregates), so retiring that module changes no existing requirement.

## Business rules affected

Consulted `blueprint/business-rules-index.json` for `business-partner-portal`, `common` and `fiscal`
(BR-BPP-001..005, BR-BPP-LEGAL-ENTITY-001/002, BR-BPP-SUPPLIER-DOCUMENT-001..005,
BR-COMMON-LANG-001/002). None cites `operation-type`/`operationType`, and no rule governs the new
catalog. The catalog has no hand-written logic, so no new rule is declared.

None

## Harness rules applicable

- HR-BRIDGES-002 — COMPLY. The two cross-BC links, `FiscalTax.country → CommonCountry` and
  `FiscalTax.administrativeAreaLevel1 → CommonAdministrativeAreaLevel1`, are declarative persistence
  relations: the generated field-schema imports only `common`'s `domain/` (exception E1) and both
  relations live in `crossBcRelations` of `aurora-drizzle-schema.ts` (exception E2). No behavioral
  cross-BC dependency is added; T-148 will need a port.
- HR-CODEGEN-001 — COMPLY. Generated files are edited in place (tax form null-guard inside
  `/* #region customizations */`); `.origin` files are reconciled hunk by hunk.
- HR-MODULES-001 — COMPLY. `fiscal` is wired through the generated `@api/fiscal/fiscal.module.ts`; no
  parallel module.
- HR-BARRELS-002 — COMPLY. Nothing is added under `@bridges/`.
- HR-BARRELS-004 — COMPLY. Generated code imports by barrel; hand edits (registries, spec inventory)
  keep the existing barrel imports.
- HR-PERSISTENCE-001 — COMPLY. Generated `update` handlers use `Obj.diffAtomic`; no hand-written write
  handler.
- HR-FLOWS-001 — COMPLY. No hand-written protocol flow.
- HR-ACL-001 — COMPLY. No `as unknown as` cast.
- HR-ARTIFACTS-001 — COMPLY. The packager mirror under `packages/cli/src/templates/` is regenerated with
  `node scripts/packager/publish.mjs` and gated by `pnpm test:packager`.

## Impact

- `blueprint/fiscal/` (new: 3 YAMLs, locks, CONTEXT.md); `blueprint/business-partner-portal/`
  (operation-type YAML/locks removed, CONTEXT.md).
- Backend: new `@app/fiscal/`, `@api/fiscal/`; `app.module.ts`; `@app/business-partner-portal/`
  and `@api/business-partner-portal/` (operation-type removed); `@config/drizzle/aurora-drizzle-schema.ts`
  (+ spec: 15 tables / 23 cross-BC entries, `fiscalSchema` in the per-BC list),
  `@config/drizzle/aurora-field-schemas.ts` (+ spec: 71 → 74 aggregates); `@api/graphql.ts`;
  two migrations under `src/database/migrations/drizzle/` (the BC's drop+create, then the
  `administrativeAreaLevel1Id` column on `fiscal_tax` — a second migration because the dev database
  already applied the first one).
- Frontend: new `apps/fiscal/`; admin `routes.ts`, `navigation-data.ts`, `nav-main.ts`,
  `aurora.types.ts`; `apps/business-partner-portal/` (operation-type removed);
  `public/i18n/fiscal/`, `public/i18n/business-partner-portal/`, `public/i18n/navigation/`.
- Packager mirror under `packages/cli/src/templates/` (PR marked for human review).
- GraphQL API: new `fiscal*` queries/mutations guarded by `fiscal.*` permissions; the
  `businessPartnerPortal*OperationType*` operations disappear (no consumer).
- Database: DROP `business_partner_portal_operation_type`; CREATE `fiscal_tax_group`, `fiscal_tax`,
  `fiscal_position`, `fiscal_tax_position`; ALTER `fiscal_tax` ADD COLUMN
  `administrative_area_level_1_id` (second migration).
