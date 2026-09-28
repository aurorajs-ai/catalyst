## Context

See proposal.md (Why) for motivation and specs/fiscal-modules/spec.md for the behavior contract.

State of `main` that shapes the approach:

- `business-partner-portal/operation-type` is generated and merged (T-123), with migration
  `20260921172510_add-business-partner-portal-operation-type`. Its table has 0 rows in dev; ACME is
  not deployed (T-160).
- The CLI registers a NEW bounded context by itself (`code-writer.ts`: `app.module.ts`,
  `auroraDrizzleSchema`/`auroraDrizzleRelations` spreads, admin `routes.ts`, `navigation-data.ts`,
  `nav-main.ts`, the two `@config/drizzle` registries) and upserts cross-BC entries into
  `crossBcRelations`. It has no move/delete primitive: removing a module is manual.
- `aurora-drizzle-schema.spec.ts` pins 14 tables / 21 cross-BC entries and lists the per-BC schemas
  by hand; `aurora-field-schemas.spec.ts` pins 71 registered aggregates (pivots included, e.g.
  `IamRoleAccount`) and has one pre-existing failing test on `main` ("exactly five aggregates declare
  a masked property"), unrelated to this change.
- BC-scope blind spot (`.claude/skills/catalyst-cli/SKILL.md`): `<bc>.seed.ts`,
  `<bc>.navigation.ts` and `<bc>-icons.providers.ts` are rewritten wholesale on every regen of any
  module of the BC, with no `.origin`.
- The worktree still holds EMPTY directories left by the earlier attempt
  (`@app/business-partner-portal/{tax,tax-group,fiscal-position,tax-fiscal-position}`,
  `apps/business-partner-portal/tax-fiscal-position`). Git does not track them; they are removed so
  nobody mistakes them for live modules.

## Goals / Non-Goals

**Goals:**
- Generate the `fiscal` BC from YAML with zero pending `.origin` files and a boot that seeds cleanly.
- Retire `operation-type` completely, including its table, in the same PR and the same migration.
- Keep the counting invariants in the two `@config/drizzle` specs exact (no loosened asserts).

**Non-Goals:**
- Any matching logic, default positions, or invoice wiring (T-125/126/127/148/210/211).
- Fixing the `.eta` template that emits an unguarded `itemLabelOf` for nullable display fields.
- Cleaning up the orphaned `businessPartnerPortal.operationType.*` permissions in deployed databases.

## Decisions

### D1 — Carry the backup YAMLs over, renamed to the new BC
The three YAMLs of `backup/T-124-bpp-catalog` are the source (fields, descriptions, enum lists,
excluded operations, icons), adapted: `boundedContextName: fiscal`; aggregates `FiscalTaxGroup`,
`FiscalTax`, `FiscalPosition`; `fiscal-position` → module `position` (`moduleNames: positions`);
tax m2m field `fiscalPositions` → `positions` (`singularName: position`); pivot
`tax-fiscal-position` → `tax-position` (`moduleNames: taxes-positions`, aggregate
`FiscalTaxPosition`, keys `taxId` + `positionId`, both `avoidConstraint: true`, `excludedOperations`
count, getRaw, max, min, sum, updateAndIncrement, upsert — the `iam/role` permissions canon), with
`pivot.boundedContextName: fiscal` written explicitly (not inferred; a wrong value silently generates
the pivot in another BC). Descriptions that speak of "this bounded context" or of the invoice header
label "Operation" are rewritten for the fiscal BC. Alternative — design the YAMLs afresh: rejected,
the backup was already reviewed field by field.

### D2 — Index names: explicit, `fiscal_` prefixed (decision taken in planning)
Every `indexName` of the backup (`bpp_tax_code`, …) is renamed to `fiscal_<module>_<field>`
(`fiscal_tax_code`, `fiscal_tax_group_row_id`, `fiscal_position_code`, …), which equals the CLI
default and stays far below 63 characters. Keeping them explicit makes the migration reviewable by
grep and avoids a collision with any leftover `bpp_*` name. Alternative — drop `indexName`: same
result, less greppable.

### D3 — Generation order: targets first, then the tax
Generate back+front for `fiscal/tax-group`, then `fiscal/position`, then `fiscal/tax` (which emits
the pivot). Targets first means the tax is emitted once, against relation targets that already
exist; any `.origin` a later generate leaves on an earlier module is reconciled hunk by hunk
(relevance first). After the LAST generate, verify the three BC-scope files:
`fiscal.seed.ts` (one permission block per module, no duplicated name), `fiscal.navigation.ts` (three
entries) and `fiscal-icons.providers.ts` (three icons). The `catalyst-regen-review` hook blocks on
duplicated permissions; the navigation/icon check is by eye. A re-proposed `@api/fiscal/fiscal.seeder.ts`
on a later generate is drift: keep the first-generated file.

### D4 — Tax form null-guard stays a hand edit
`CommonCountry.name` is nullable and the generated tax form calls `itemLabelOf` on `countryOptions`
unguarded. The guard is written inside `/* #region customizations */`, mirroring
`legal-entity-form.component.ts`, so regens keep it (HR-CODEGEN-001). The template fix is out of
scope (tracked separately).

### D5 — Manual teardown of operation-type
Delete, in one commit: the YAML and both locks; `@app/business-partner-portal/operation-type/`,
`@api/business-partner-portal/operation-type/`, `apps/business-partner-portal/operation-type/`; and
its blocks in `business-partner-portal.seed.ts`, `.relations.ts`, `@app/.../index.ts`,
`business-partner-portal.module.ts`, `aurora-field-schemas.ts` (+ its spec), frontend
routes/navigation/icons, i18n (`business-partner-portal/*.json`,
`navigation/*.json`), GraphQL types (regenerated, not hand-edited: `pnpm back:graphql:types`,
`pnpm front:graphql:types`), and its CONTEXT.md row. `lucideGlobe` leaves the bpp icons provider
(measured: operation-type is its only bpp user). The only acceptance check is a clean grep for
`operation-type|operationType|OperationType|operation_type` outside migration history and the
packager mirror of that history. Alternative — keep the table as dead weight: rejected by the owner.

### D6 — One migration for drop + create
After teardown and generation, `pnpm db:generate --name add-fiscal-bounded-context` produces one
folder with `DROP TABLE business_partner_portal_operation_type` and the four `CREATE TABLE fiscal_*`.
Measured: drizzle-kit pairs the vanished table with each new one and asks rename-vs-create for the
four fiscal tables (`missing_hints`, exit 2). Answer every one with `"type":"create"`, using the exact
JSON drizzle-kit prints, and never `"rename"`: a rename would carry the old table's identity sequence
and rows into a fiscal table, while the decided outcome is DROP + CREATE. Then verify the SQL has one
`DROP TABLE "business_partner_portal_operation_type"`, four `CREATE TABLE "fiscal_*"` and no `RENAME`.
Check index-name uniqueness in the SQL (`uniq -c`), then `pnpm db:check` must be clean.

### D7 — Counting invariants updated, not loosened (HR-BRIDGES-002)
- `aurora-drizzle-schema.spec.ts`: add `fiscalSchema` (and its relations import) to the per-BC list;
  add the entry `{ crossBc: [{ label: 'country', targetKey: 'commonCountry' }, { label:
  'administrativeAreaLevel1', targetKey: 'commonAdministrativeAreaLevel1' }], ownRelations:
  fiscalRelations.fiscalTax, tableKey: 'fiscalTax' }` to `CROSS_BC_INVENTORY`; pin 15 tables / 23
  entries (`fiscalTax` carries both the `country` and, per D10, the `administrativeAreaLevel1`
  cross-BC relation) and update the comments that state the counts.
- `aurora-field-schemas.spec.ts`: 71 − 1 (`BusinessPartnerPortalOperationType`) + 4 (`FiscalTaxGroup`,
  `FiscalTax`, `FiscalPosition`, `FiscalTaxPosition`) = 74, measured after generation.
The relation to `common/country` is the declarative exception E1/E2 of HR-BRIDGES-002; no port.

### D8 — Test strategy
No hand-written logic: every fiscal file is CLI-generated (`@aurora-catalyst-generated`), so TDD is
exempt and no new specs are generated. The evidence is the existing invariant suites plus builds,
run scoped: `pnpm --filter aurora-back test aurora-drizzle-schema` and
`pnpm --filter aurora-back test aurora-field-schemas` (the second must fail only on the pre-existing
masked-property test), `pnpm db:check`, backend `tsc --noEmit` filtered to `fiscal`/
`business-partner-portal`, frontend `npx tsc --noEmit -p frontend/tsconfig.app.json`, and a boot of the
backend (seed without `21000`). The T-124 "Test command" (`… test business-partner-portal/tax`)
predates the BC split and matches nothing; it is replaced by the two scoped runs above.

### D9 — Review gates
The change adds guarded endpoints and seeds permissions (authorization surface) and drops a table
(data boundary): `/security-review` in fresh context, then `judgment-day` with two blind judges. The
packager mirror is regenerated by script and gated by `pnpm test:packager`; the PR is marked for
human review because it touches `packages/cli/`.

### D10 — Optional tax territory
`fiscal/tax.administrativeAreaLevel1Id`: nullable many-to-one to `common/administrative-area-level-1`,
cross-BC declarative like `countryId` (HR-BRIDGES-002 exceptions E1/E2), `avoidConstraint: true`, no
FK enforced. Owner-approved scope addition (not in the original T-124 ACs).

Why not a country-level-only catalog (the shape this change shipped with first): several real taxes
share their country's ISO code with the mainland but apply only in part of it — IGIC applies only in
the Canary Islands (ES), IPSI only in Ceuta and Melilla (ES), and Portugal's Madeira and Azores carry
their own regional VAT rate — so `countryId` alone cannot tell a Canarias-only IGIC tax apart from a
mainland-Spain VAT tax; both would carry `countryId = ES`. The region, not the country, is what
disambiguates them. NULL region means "whole country" (the common case — most taxes are not
territory-restricted); a set region narrows the tax to that territory. The matching rule that
consumes the region (try the receiving legal entity's own region first, fall back to country-only) is
explicitly deferred to T-148 — this catalog only stores the relation, it does not implement matching.

Alternative — encode the territory in the tax `code` only (e.g. `ES_IGIC_7_P` already signals
Canarias by convention): rejected, because a `code` is a free-text convention with no relational
integrity — nothing stops a future tax from using a code that lies about its territory, and nothing
lets a reader (or a future matching rule) query "all taxes for this region" without parsing the code
string. A real FK is queryable and consistent with how `countryId` itself is modelled.

A second migration, not a hand-edit of the first: the dev database already applied migration
`20260928153045_add-fiscal-bounded-context` (the owner booted the stack between the two rounds of this
change), so the first migration's `migration.sql`/`snapshot.json` are now a *deployed* boundary —
editing them by hand would desync every database that already ran them from `snapshot.json`, exactly
the incident `catalyst-schema-migrations` exists to prevent. `pnpm db:generate --name
add-fiscal-tax-region` produces a plain `ALTER TABLE "fiscal_tax" ADD COLUMN
"administrative_area_level_1_id" uuid` plus its index, chained correctly off the existing snapshot.

## Risks / Trade-offs

- [BC-scope files rewritten silently] → D3 verification after the last generate; hook blocks
  duplicated permissions.
- [drizzle-kit reads drop+create as a rename] → D6: answer every hint with "create", never "rename"; verify no RENAME in the SQL.
- [Orphaned `businessPartnerPortal.operationType.*` permissions in seeded databases] → accepted;
  recorded in the PR as a deploy note. They grant access to nothing once the API is gone.
- [Shared dev database with migrate-on-boot] → booting this worktree applies the DROP to the shared
  dev DB before merge; acceptable (0 rows, owner's decision), noted in the PR.
- [A BC with one consumer] → deliberate YAGNI trade-off (proposal, Why).
- [T-124 ACs #1 (deducible, "tipos de operación") and #3 contradict the owner's decisions] → the ACs
  are reworded on the board to the decided scope before being ticked (tasks 1.3, 10.3).

## Migration Plan

Deploy = the single drizzle migration at boot (or `pnpm db:migrate`), then the seed adds the `fiscal`
permissions. Rollback before any fiscal data exists: revert the PR and hand-write a migration that
drops the fiscal tables and recreates `business_partner_portal_operation_type` from its original
migration. Assign the new `fiscal.*` permissions to roles by hand in the IAM panel.
