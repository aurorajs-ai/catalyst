---
id: doc-2
title: T-21 ledger 1 - dashboard pilot and SDL guard fix
type: specification
created_date: '2026-09-13 14:54'
updated_date: '2026-09-13 14:54'
---
# T-21 pilot — `dashboard` bounded context, backend scope

Branch `task/T-21` (worktree `.claude/worktrees/T-21`), base `origin/main` @ `4bad799f9`.
CLI: the worktree binary `node packages/cli/bin/run.js`, built from the branch
(`pnpm cli:build`). Its `dist` contains T-59 (`data-access` sub-barrel), T-63
(`@app/<module>/domain` specifier) and the SDL fix below. The global `catalyst`
binary was NOT used: its `dist` predates T-59/T-63.

Diffs: `/tmp/t21-pilot-cli-fix.diff` (commit `0b83f06c8`), `/tmp/t21-pilot-dashboard.diff`
(pilot reconciliation). Proposal diffs as evaluated: `/tmp/t21-rec/diffs/`, final recurring
proposals: `/tmp/t21-rec/final-diffs/`. Regen logs: `/tmp/t21-rec-*.log`.

## 1. Scope consensus (agreed with the coordinator on 2026-09-13)

The acceptance criterion names 10 bounded contexts. The inventory keeps all 10; the sweep
regenerates the 8 that are materialized in `backend/src/@app/`. It is NOT reported as
"10 regenerated".

| BC | Status | Evidence |
| --- | --- | --- |
| business-partner-portal, production-planning, hub, dashboard, o-auth, reporting, biller, iam | Regenerate (materialized) | module directories exist under `backend/src/@app/<bc>/` |
| support | Not applicable | no `backend/src/@app/support`; legacy lock format `blueprint/support/<module>-lock.json` (paths `src/...`) that `loadLockFiles` never reads; `openspec/changes/archive/2026-09-09-generate-cross-bc-drizzle-relations/tasks.md:138-145` (owner gate skips it) |
| whatsapp | Not applicable | same evidence as `support` |

Inside `business-partner-portal`, two YAML modules are absent from the code and are NOT
fabricated:

- `partner-address`: phase 2, blocked on migrating BC `common` (`blueprint/business-partner-portal/CONTEXT.md:25,82-87,94-96`).
  Its lock has 152 entries for files that do not exist.
- `legal-entity`: same dependency, not documented in `CONTEXT.md`. No lock, no code, no
  YAML references it. Its 4 relations target `common/country` and
  `common/administrative-area-level-1..3`; the three area modules do not exist in
  `backend/src/@app/common` (only `country`, `lang`). Its index name
  `bpp_partner_addr_admin_area_lvl3_id` is copied from `partner-address`. Generating it
  would produce code that does not compile (the owner-side failure class measured in T-4.2).

Interpretation: T-21 absorbs template drift in materialized code. Generating absent modules
is new functionality and contradicts a documented product decision.

## 2. Incident and root cause (first pilot run)

`generate back module --name=dashboard/layout-item --force` aborted with
`[PARTIAL EMISSION] … Syntax Error: Expected Name, found "}"`. Cause:
`graphql.eta` opened `type Query {` / `type Mutation {` whenever the aggregate had
properties, without checking that any resolver was allowed. `layout-item` excludes every
resolver (IDOR hardening), so the template emitted empty blocks, the formatter rejected the
SDL, and step 3 (`generateApiFiles`) threw. Never executed: the rest of `@api` (`.graphql`,
`@api/.../index.ts`), step 6 `addReferences`, postman, `saveSchema`.

Also in that run: `graphql:types` failed because a `.origin.graphql` proposal was on disk and
the typings loader merged it (`Query.dashboardMyLayoutLayout` with two types). Rule applied in
the recovery: `--noGraphQLTypes` during regen, `graphql:types` only with zero `.origin` files.

The first writer agent was terminated (600 s limit). It had applied 4 hunks and rejected 10
proposals without writing justifications. Recovery reconstructed and re-evaluated all of them.

## 3. CLI fix — commit `0b83f06c8` (separate commit)

`packages/cli/src/templates/codegen/backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta`:
each resolver is resolved once (`allowedQueries`, `allowedMutations`); `type Query` opens only
if `(hasProperties && any allowed query) || additional API queries`, same for `Mutation`.
No transport is re-enabled: the per-field guards read the same `isAllowPath` answers as before.

Evidence:

- New test `packages/cli/test/codegen/backend/graphql-sdl-empty-operation-blocks.test.ts`
  (5 cases). The first 4 cases against the HEAD template: 3 failing, 1 passing (the "nothing
  excluded" over-suppression guard). Against the fix: 5 passing. The fifth case (partial
  exclusion) was added after the fresh review: with the guard mutated from `some` to `every`
  it fails (4 passing, 1 failing); restored template: 5 passing.
- Byte-identical renders before/after for 5 non-affected schemas (default,
  `excludedOperations`, `excludedFiles` on two resolvers, additional APIs, no properties).
- `pnpm cli:test`: 2628 passing (2623 + 5), lint 0 errors (65 pre-existing warnings).
- `node scripts/packager/publish.mjs`: EXIT 0, no mirror drift.
- No mirror impact: `templates/codegen/` is not a packager mirror.

## 4. Reconstruction of the 10 rejected proposals

With the lock and templates unchanged, `generate back module --name=dashboard/layout --force
--noGraphQLTypes` reproduced exactly the same 10 `.origin` files. Lock and YAML unchanged.
Files whose disk content equalled the lock hash were overwritten with identical content (no diff).

## 5. Per-file, per-hunk decisions

Diff direction: `-` = current file, `+` = template proposal.
ADOPT = the template form is applied to the current file. KEEP = the current text stays.

### 5.1 `dashboard/layout` proposals (10)

| File | Hunk | Content | Decision | Justification |
| --- | --- | --- | --- | --- |
| `backend/src/@api/dashboard/layout/controllers/dashboard-my-layout-layout.controller.ts` | 1 | drops MANUALLY MAINTAINED header; swaps `CurrentAccount` import for `QueryStatement`/`Body` | KEEP | the header documents the principal scoping; the imports serve hunk 2 |
| same | 2 | replaces `@CurrentAccount()` with client `query`/`constraint` body args | KEEP | re-opens the IDOR: the caller could read another owner's layout; breaks BR-DASHBOARD-LAYOUT-001 read path |
| `backend/src/@api/dashboard/layout/controllers/dashboard-save-my-layout-layout.controller.ts` | 1 | drops header; `CurrentAccount` → `QueryStatement` import | KEEP | same as above |
| same | 2 | payload `DashboardUpdateLayoutByIdDto` + client `constraint`, no principal | KEEP | the save path must resolve the layout from the JWT principal (IDOR hardening) |
| `backend/src/@api/dashboard/layout/resolvers/dashboard-my-layout-layout.resolver.ts` | 1 | drops header; import changes | KEEP | same as controller |
| same | 2 | `@Args query/constraint`, returns `DashboardLayout[]` | KEEP | re-opens IDOR and changes the public return type (`DashboardLayout \| null`) consumed by the frontend |
| `backend/src/@api/dashboard/layout/resolvers/dashboard-save-my-layout-layout.resolver.ts` | 1 | drops header; import changes | KEEP | same |
| same | 2 | payload `DashboardUpdateLayoutByIdInput` + `constraint` | KEEP | removes principal scoping and the custom `DashboardSaveMyLayoutInput` contract (items array) |
| `backend/src/@api/dashboard/layout/graphql/dashboard-layout.graphql` | 1 | removes comment on unexposed inputs | KEEP | the comment records a non-derivable security constraint |
| same | 2 | removes `DashboardSaveMyLayoutItemInput`/`DashboardSaveMyLayoutInput`, generic `dashboardMyLayoutLayout(query, constraint): [DashboardLayout]!`, generic save payload | KEEP | functional customization: custom inputs and principal-scoped signatures; adopting breaks save-my-layout and re-opens IDOR |
| `backend/src/@api/dashboard/layout/index.ts` | 1 | removes MANUALLY MAINTAINED header | KEEP | documents the pruned public surface |
| `backend/src/@app/dashboard/layout/index.ts` | 1 | removes header | KEEP | documents why only create+find services survive |
| same | 2 | shortens the drizzle-kit import-order comment | KEEP | the comment records a tooling constraint (export before import breaks drizzle-kit) |
| same | 3 | shortens section comments | KEEP | they state which consumers reuse the exports |
| `backend/src/@app/dashboard/layout/application/my-layout/dashboard-my-layout-layout.handler.ts` | 1 | replaces the implementation with a `TODO` scaffold returning `[]` | KEEP | hand-written business logic (account + `roleId isNull` filter, `relations.items`, BR-DASHBOARD-LAYOUT-001) |
| `backend/src/@app/dashboard/layout/application/save-my-layout/dashboard-save-my-layout-layout.handler.ts` | 1 | replaces 186 lines (XOR guard, server-side upsert, items replace, DoS caps) with a `TODO` scaffold | KEEP | hand-written business logic; BR-DASHBOARD-LAYOUT-001 and IDOR hardening |
| `backend/src/@app/dashboard/layout/infrastructure/drizzle/dashboard-drizzle-layout.schema.ts` | 1 | removes header, `sql` import, adds `.generatedByDefaultAsIdentity()` to `row_id` | KEEP | header+import serve hunk 2; identity: see §5.3 |
| same | 2 | removes the partial unique index `dashboard_layout_account_id_unique WHERE role_id IS NULL` | KEEP | DB-level guard against the find-or-create TOCTOU (BR-DASHBOARD-LAYOUT-001, #6); not YAML-expressible |

### 5.2 `dashboard/layout-item` proposals

| File | Hunk | Content | Decision | Justification |
| --- | --- | --- | --- | --- |
| `backend/src/@app/dashboard/layout-item/index.ts` | 1 | removes MANUALLY MAINTAINED header | KEEP | documents the IDOR-pruned surface |
| same | 2 | shortens drizzle-kit import-order comment | KEEP | tooling constraint |
| same | 3 | shortens two section comments | KEEP | they name the reusing consumer |
| same | 4 | `DashboardLayoutItemServices` order `Create, Get, FindById, DeleteById` | ADOPT | equivalent: provider array order has no effect in NestJS; no lint rule sorts arrays (backend has only Prettier + organize-imports) |
| `backend/src/@app/dashboard/layout-item/infrastructure/drizzle/dashboard-drizzle-layout-item.schema.ts` | 1 | `.generatedByDefaultAsIdentity()` on `row_id` | KEEP | see §5.3 |
| `backend/src/@api/dashboard/layout-item/graphql/dashboard-layout-item.graphql` (first emitted by the fixed CLI) | 1 | removes the trailing comment "layout-item exposes NO Query or Mutation operations" | KEEP | security documentation. All types and inputs are identical: the fixed template emits the same SDL as the hand-maintained file |
| `backend/src/@api/dashboard/layout-item/index.ts` (first emitted by the fixed CLI) | 1a | removes MANUALLY MAINTAINED header | KEEP | explains why the empty arrays stay declared (spread in `dashboard.module.ts`) |
| same | 1b | adds section scaffolding `// 2 - export controllers` … `export {};` (x2) | ADOPT | equivalent: `export {}` is a no-op in an ES module; Prettier accepts it |

### 5.3 `row_id` identity (both schemas)

Read-only query (`pnpm db:query`, `information_schema.columns`):
`dashboard_layout.row_id` and `dashboard_layout_item.row_id` → `is_identity = NO`,
`column_default = nextval('..._row_id_seq')`. Baseline migration
`20260705093120_baseline/migration.sql`: `"row_id" bigint NOT NULL`. Across the database,
39 of 66 `row_id` columns are identity. Adopting the hunk makes drizzle-kit generate an
ALTER to identity: an unjustified migration outside the drift sweep. KEEP. The proposal
recurs on every regen.

### 5.4 Hunks applied by the first run, re-evaluated

| File | Hunk | Decision | Justification |
| --- | --- | --- | --- |
| `backend/src/@api/dashboard/dashboard.seeder.ts` | `conflictTarget` before `conflictUpdateFields` (x2) | ADOPT (kept) | equivalent object literal; no sort rule |
| `backend/src/@app/dashboard/layout/application/find/dashboard-find-layout.service.ts` | `return await repo.find(…)` → `const layout = await …; return layout;` | ADOPT (kept) | equivalent inside an async method with no try/catch |
| `backend/src/@app/dashboard/layout-item/application/find/dashboard-find-layout-item-by-id.service.ts` | same shape | ADOPT (kept) | same |
| `backend/src/@app/dashboard/layout-item/application/get/dashboard-get-layout-items.service.ts` | same shape | ADOPT (kept) | same |

Once adopted, these files equal the template output (sha1 = lock) and stop producing `.origin`.

### 5.5 Writes without `.origin`

| File | Change | Decision | Justification |
| --- | --- | --- | --- |
| `backend/src/@app/dashboard/dashboard.relations.ts` | step 6 patch `[FILE PATCHED] declareBackSchemaInBcRelations`: adds `dashboardLayoutItem.layout: r.one.dashboardLayout(...)` | ADOPT | contract output for the `layoutId` many-to-one in `layout-item.aurora.yaml`; intra-BC; layout-item has no transport |
| same | removes the `MANUALLY COMPLETED` comment | ADOPT | coverage proof: the comment, import, schema key and relation block were removed, and a regen re-emitted the import, key and relation byte-identically. This meets the condition the comment states ("remove if a fixed CLI regen re-emits it") |
| `blueprint/dashboard/.locks/back/layout-item.lock.json` | 2 integrities (`.graphql`, `@api/.../index.ts`) | ADOPT | the lock records the fixed template output |
| `blueprint/dashboard/layout-item.aurora.yaml` | `saveSchema` (step 10) removes 14 comment lines (IDOR notes in `excludedFiles`) | KEEP (restored with `git checkout`) | the comments document the security exclusion. No non-comment line changed. Deviation: `saveSchema` drops YAML comments (generator behaviour, not fixed here) |
| `backend/src/@app/dashboard/dashboard.seed.ts` | none | — | unchanged (AVOID_OVERWRITING); 13 `dashboard.` permission names |
| `blueprint/dashboard/.locks/back/layout.lock.json`, `blueprint/dashboard/layout.aurora.yaml` | none | — | unchanged |

## 6. Coverage and idempotence

- `layout` (fixed CLI): EXIT 0, 10 `.origin`, 0 patches.
- `layout-item` (fixed CLI): EXIT 0, all steps executed (`@api` barrel + `.graphql`, `addReferences`
  with 1 patch, postman, `saveSchema`), 4 `.origin`.
- Final pass over both modules after reconciliation: tracked diff byte-identical before/after
  (`cmp`), 0 patches, 14 recurring proposals. 11 are identical to the evaluated diffs. The other
  3: `@app/.../layout-item/index.ts` changed because its ADOPT hunk 4 was applied, and
  `@api/.../layout-item/dashboard-layout-item.graphql` and `@api/.../layout-item/index.ts`
  were first emitted by the fixed CLI and evaluated in §5.2 (only KEEP hunks remain). All rejected
  file by file. Zero `.origin` on disk at the end.

## 7. Verification against baseline

| Check | Baseline (pre-regen) | Post-reconciliation |
| --- | --- | --- |
| `pnpm --filter aurora-back test` | 255 suites / 2241 tests passed | 255 / 2241 passed |
| `aurora-drizzle-schema.spec.ts` | green | 37/37 passed; pins unchanged (`CROSS_BC_INVENTORY` 14, entries 18): the new relation is intra-BC |
| `npx tsc --noEmit -p tsconfig.json --incremental false` (backend) | EXIT 0, 6586 files | EXIT 0, 6586 files |
| `pnpm --filter aurora-back graphql:types` (no `.origin` on disk) | failed in the first run (stale `.origin.graphql`) | EXIT 0; `src/@api/graphql.ts` unchanged |
| `pnpm hr:lint-barrels` | EXIT 2, 46 findings (1 dashboard) | EXIT 2, identical 46 findings (sorted diff empty) |
| `prettier --check` on changed backend files | — | all files pass |
| `app.e2e` boot probe | 1/1 passed | 1/1 passed |
| `pnpm cli:test` | 2623 passing | 2627 passing |

Pre-existing dashboard barrel finding (unchanged, generated file):
`HR-BARRELS-004 dashboard-drizzle-layout-item.schema.ts:5 → @app/dashboard/layout`.

## 8. Deviations and open items

1. The first writer agent applied/rejected proposals without a ledger and was killed; fully re-done above.
2. `saveSchema` strips YAML comments on every regen (restored by hand; recurs on the next regen).
3. KEEP decisions recur as `.origin` on every regen (security customizations and `row_id`).
4. AC status: AC1 not claimed literally (8 of 10 applicable; only `dashboard` done). AC2/AC3 met
   for `dashboard`. AC4 (hub) not yet applicable. AC5/AC6 green on this tree.
5. Remaining 7 BCs not regenerated (by instruction).

## 9. Review and commits

Fresh-context review (read-only, opus): no defects; conformity items 1-10 present with
evidence. Findings addressed: partial-exclusion test added (§3), §6 wording corrected.
Accepted nit: `backend/src/@api/dashboard/layout-item/index.ts` keeps two `export {};`
lines (template form, ADOPT 1b).

| Commit | Content |
| --- | --- |
| `0b83f06c8` | `fix(cli)`: SDL Query/Mutation guards + test (not pushed; amended once before any push) |
| `f8c2cbed5` | `refactor(dashboard)`: pilot reconciliation (8 files) |

Not pushed, no PR opened: the task continues with the remaining bounded contexts.
