## 1. Workspace preparation

- [x] 1.1 In the worktree `.claude/worktrees/T-124` on branch `task/T-124` (based on `origin/main`), run `bash scripts/worktree-link.sh`, `pnpm install`, `pnpm --dir packages/cli install` and `pnpm cli:build`; verify `git status` shows only this change's `openspec/` folder and `catalyst --version` runs from this worktree's build
- [x] 1.2 Remove the empty directories left by the earlier attempt (`backend/src/@app/business-partner-portal/{tax,tax-group,fiscal-position,tax-fiscal-position}`, `frontend/src/app/domains/admin/apps/business-partner-portal/tax-fiscal-position`) with `find <dir> -type d -empty -delete`; verify none of them exists
- [x] 1.3 (Orchestrator, with the owner) Reword T-124 on the board to the decided scope before any AC is ticked: AC #1 without "deducible" and with group/scope, AC #3 "posiciones fiscales" instead of "tipos de operación", label `bc:fiscal`, and the Test command replaced by the two scoped runs of tasks 5.1 and 5.2; verify with `backlog task view T-124`

## 2. Retire business-partner-portal/operation-type

- [x] 2.1 Delete `blueprint/business-partner-portal/operation-type.aurora.yaml` and its locks `.locks/back/operation-type.lock.json` and `.locks/front/operation-type.lock.json`
- [x] 2.2 Delete `backend/src/@app/business-partner-portal/operation-type/` and `backend/src/@api/business-partner-portal/operation-type/`, and remove the operation-type blocks from `business-partner-portal.seed.ts` (whole `#region businessPartnerPortal.operationType`), `business-partner-portal.relations.ts`, `@app/business-partner-portal/index.ts` and `@api/business-partner-portal/business-partner-portal.module.ts`
- [x] 2.3 Remove `BusinessPartnerPortalOperationType` from `backend/src/@config/drizzle/aurora-field-schemas.ts` (import and map entry)
- [x] 2.4 Delete `frontend/src/app/domains/admin/apps/business-partner-portal/operation-type/` and remove its entries from `business-partner-portal.routes.ts`, `business-partner-portal.navigation.ts` and `business-partner-portal-icons.providers.ts` (`lucideGlobe`, its only bpp user)
- [x] 2.5 Remove the operation-type keys from `frontend/public/i18n/business-partner-portal/{en,es}.json` and `frontend/public/i18n/navigation/{en,es}.json`; verify both files still parse as JSON
- [x] 2.6 Verify the teardown: `grep -rniE "operation-type|operationType|operation_type" backend/src frontend/src frontend/public blueprint --exclude-dir=migrations` returns only `backend/src/@api/graphql.ts` and `frontend/src/app/aurora.types.ts` (regenerated in 4.4)

## 3. Fiscal YAML schemas (D1, D2)

- [x] 3.1 Create `blueprint/fiscal/tax-group.aurora.yaml` from the backup (`git show backup/T-124-bpp-catalog:blueprint/business-partner-portal/tax-group.aurora.yaml`): `boundedContextName: fiscal`, `aggregateName: FiscalTaxGroup`, index names `fiscal_tax_group_*`, descriptions adapted to the fiscal BC
- [x] 3.2 Create `blueprint/fiscal/position.aurora.yaml` from the backup `fiscal-position.aurora.yaml`: `moduleName: position`, `moduleNames: positions`, `aggregateName: FiscalPosition`, index names `fiscal_position_*`; drop the "shown as Operation on the invoice header" sentence (T-125 decides the label)
- [x] 3.3 Create `blueprint/fiscal/tax.aurora.yaml` from the backup `tax.aurora.yaml`: `aggregateName: FiscalTax`, index names `fiscal_tax_*`, `taxGroupId` → `FiscalTaxGroup` / `fiscal/tax-group`, `countryId` → `CommonCountry` / `common/country`, the m2m field renamed `positions` (`singularName: position`, `aggregateName: FiscalPosition`, `modulePath: fiscal/position`) with pivot `boundedContextName: fiscal`, `moduleName: tax-position`, `moduleNames: taxes-positions`, `aggregateName: FiscalTaxPosition`, keys `taxId` + `positionId` (both `avoidConstraint: true`) and the canon `excludedOperations`; no `deductible` field
- [x] 3.4 Validate the three YAMLs: every property has a description, every `indexName` ≤ 63 characters and unique, the m2m block validates with ajv against the aurora schema (canon `blueprint/iam/role.aurora.yaml`), and `grep -n "business-partner-portal\|BusinessPartnerPortal\|bpp_" blueprint/fiscal/*.yaml` returns nothing

## 4. Generation (D3, D4)

- [x] 4.1 Generate `fiscal/tax-group` back and front (`catalyst generate back module --name=fiscal/tax-group`, then `front`); verify the new BC is registered (`app.module.ts`, `aurora-drizzle-schema.ts` spreads, admin `routes.ts`, `navigation-data.ts`, `nav-main.ts`) and `catalyst origin list` is empty or reconciled hunk by hunk
- [x] 4.2 Generate `fiscal/position` back and front; reconcile any `.origin` file one file at a time (relevance first); keep the first-generated `backend/src/@api/fiscal/fiscal.seeder.ts` if a re-proposal appears
- [x] 4.3 Generate `fiscal/tax` back and front (emits the `tax-position` pivot); verify `crossBcRelations` in `aurora-drizzle-schema.ts` gained `fiscalTax.country → commonCountry` and `aurora-field-schemas.ts` registers `FiscalTaxGroup`, `FiscalTax`, `FiscalPosition`, `FiscalTaxPosition`
- [x] 4.4 Regenerate GraphQL types (`pnpm back:graphql:types`, `pnpm front:graphql:types`); verify `graphql.ts` and `aurora.types.ts` contain `FiscalTax` and no `OperationType`
- [x] 4.5 BC-scope blind-spot check after the last generate: `fiscal.seed.ts` has one permission block per module INCLUDING THE PIVOT (`fiscal.access`, `fiscal.taxGroup.*`, `fiscal.tax.*`, `fiscal.position.*`, `fiscal.taxPosition.*` — 25 permissions in total) with no duplicated `name` inside the `permissions` array; `fiscal.navigation.ts` has the three entries with unique ids; `fiscal-icons.providers.ts` has the three icons; `git status` shows no change to `business-partner-portal.seed.ts`/`.navigation.ts`/`-icons.providers.ts` beyond task 2
- [x] 4.6 Add the null-guard for `countryOptions` in the generated `tax-form.component.ts` inside `/* #region customizations */`, mirroring `legal-entity-form.component.ts`; verify the form compiles and a country with `name = null` renders without error
- [x] 4.7 Verify `catalyst origin list` is empty and no `*.origin.*` file remains

## 5. Registries and invariant specs (D7)

- [x] 5.1 In `aurora-drizzle-schema.spec.ts`: import `fiscalSchema`/`fiscalRelations`, add `fiscalSchema` to the per-BC list, add the `fiscalTax` entry (`country → commonCountry`) to `CROSS_BC_INVENTORY`, pin 15 tables / 22 entries and update the count comments; verify `pnpm --filter aurora-back test aurora-drizzle-schema` passes
- [x] 5.2 In `aurora-field-schemas.spec.ts`: set the registry count to the measured value (expected 74 = 71 − 1 + 4); verify `pnpm --filter aurora-back test aurora-field-schemas` fails only on the pre-existing "exactly five aggregates declare a masked property" test

## 6. Migration (D6)

- [x] 6.1 Run `pnpm db:generate --name add-fiscal-bounded-context`; it asks rename-vs-create for the four fiscal tables: answer each with `"type":"create"` using the JSON it prints, never `"rename"`; verify the single new `migration.sql` drops `business_partner_portal_operation_type` and creates `fiscal_tax_group`, `fiscal_tax`, `fiscal_position`, `fiscal_tax_position`, with no `RENAME` statement
- [x] 6.2 Check the index names in the new `migration.sql` are unique (`grep -o 'INDEX "[^"]*"' … | sort | uniq -d` is empty) and `pnpm db:check` exits 0

## 7. i18n and documentation

- [x] 7.1 Curate `frontend/public/i18n/fiscal/{en,es}.json` and the fiscal keys of `frontend/public/i18n/navigation/{en,es}.json` reusing the curated values of the backup (`git show backup/T-124-bpp-catalog:frontend/public/i18n/business-partner-portal/en.json`, `es.json`, `navigation/en.json`, `es.json`), renamed to the fiscal scope and keys (`positions`, not `fiscalPositions`); verify every generated key has a value in both languages and no `businessPartnerPortal.*` tax key is left
- [x] 7.2 Write `blueprint/fiscal/CONTEXT.md` (purpose, the four modules, what belongs — the catalog and future fiscal rules such as T-210's default fiscal position — and what does not — invoices, which only reference it; dependency on `common/country`; consumers planned in T-125/T-126/T-127/T-148, the last one through a `@bridges/fiscal/` port per HR-BRIDGES-002)
- [x] 7.3 Update `blueprint/business-partner-portal/CONTEXT.md`: remove the `operation-type` row and add under Dependencies the planned dependency on `fiscal` (T-125/T-126/T-127/T-210)

## 8. Build and boot verification

- [x] 8.1 Backend: `npx tsc --noEmit -p backend/tsconfig.json`, filtered to `fiscal|business-partner-portal|@config/drizzle`, reports no error
- [x] 8.2 Frontend: `npx tsc --noEmit -p frontend/tsconfig.app.json` reports no error
- [x] 8.3 Boot the backend from this worktree (`pnpm dev`): migration applied, seed completes without Postgres `21000`, and `fiscalPaginateTaxes` with `taxGroup` and `country` eager-loaded answers for a user with `fiscal.tax.get`; the admin panel shows the `fiscal` section in English and Spanish with no raw key
- [x] 8.4 Prettier and barrels lint pass on the diff (T-124 DoD #2)

## 9. Fiscal tax territory (region) — owner-approved scope addition (D10)

- [x] 9.1 Add `administrativeAreaLevel1Id` to `blueprint/fiscal/tax.aurora.yaml` right after `countryId`: nullable many-to-one to `common/administrative-area-level-1`, index `fiscal_tax_administrative_area_level_1_id`, `avoidConstraint: true`, `select` widget, copying the exact shape of `administrativeAreaLevel1Id` in `blueprint/business-partner-portal/legal-entity.aurora.yaml`
- [x] 9.2 Regenerate `fiscal/tax` back and front with `--force`; reconcile any `.origin` hunk by hunk (relevance first), keeping the existing `countryOptions` null-guard in `/* #region customizations */`; regenerate GraphQL types (back and front)
- [x] 9.3 In `aurora-drizzle-schema.spec.ts`: add the second cross-BC entry `administrativeAreaLevel1 → commonAdministrativeAreaLevel1` to the `fiscalTax` `CROSS_BC_INVENTORY` entry, pin 15 tables / 23 entries and update the count comments; fail-then-pass proof (temporarily remove the new relation block, see the test FAIL, restore exactly, see it pass); verify `aurora-field-schemas.spec.ts` count stays 74
- [x] 9.4 Second migration: `pnpm db:generate --name add-fiscal-tax-region`; it MUST ask no hints (stop and report if it does); verify `migration.sql` is a plain `ALTER TABLE "fiscal_tax" ADD COLUMN "administrative_area_level_1_id" uuid` plus its index; `pnpm db:check` exits 0
- [x] 9.5 Curate the `fiscal.tax.AdministrativeAreaLevel1Id` (form) and `fiscal.tax.AdministrativeAreaLevel1` (list column) i18n keys in `frontend/public/i18n/fiscal/{en,es}.json` — en "Region", es "Región"; verify every `fiscal.tax.*` key the tax components use exists in both languages
- [x] 9.6 Update `blueprint/fiscal/CONTEXT.md`: the `tax` module row and the Dependencies section mention the optional dependency on `common/administrative-area-level-1`
- [x] 9.7 Backend `tsc --noEmit` filtered to `fiscal|@config/drizzle` and frontend `tsc --noEmit` (full app) report no error

## 10. Review gates

- [x] 10.1 SPEC CONFORMITY — in FRESH context, not the implementer, read-only verifier (Read/Grep/Glob + scoped Bash tests): walk every requirement and scenario of `specs/fiscal-modules/spec.md` and classify each as implemented, partial or missing with evidence (file:line and covering test or command output); ticked boxes are not evidence; any partial/missing item returns to implementation before 10.2
- [x] 10.2 `/security-review` over the change's diff in FRESH context (new guarded endpoints, seeded permissions, dropped table); fix confirmed findings before 10.3
- [x] 10.3 FINAL verification — `judgment-day` with two blind judges in FRESH context (authorization and data boundary touched): orchestrator verifies every severe finding, fix, one scoped re-judge; each judge answers for any test touched whether it would fail if the logic broke

## 11. Mirror, acceptance and PR

- [x] 11.1 Regenerate the packager mirror (`node scripts/packager/publish.mjs`) and run `pnpm test:packager`; verify it passes and the mirror diff only reflects this change
- [x] 11.2 Record the deploy notes for the PR body: orphaned `businessPartnerPortal.operationType.*` permissions stay in already-seeded databases; the new `fiscal.*` permissions must be assigned to roles by hand; booting the branch drops the old table in the shared dev database
- [x] 11.3 Tick every T-124 acceptance criterion (as reworded in 1.3) with its evidence, then commit (conventional commits) and open the PR to `main` from `task/T-124`, marked for human review because it touches `packages/cli/`
