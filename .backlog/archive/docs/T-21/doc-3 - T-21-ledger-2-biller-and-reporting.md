---
id: doc-3
title: T-21 ledger 2 - biller and reporting
type: specification
created_date: '2026-09-13 14:55'
updated_date: '2026-09-13 14:55'
---
# T-21 phase 2 — `biller` and `reporting` (backend scope)

Branch `task/T-21` (worktree `.claude/worktrees/T-21`). CLI: worktree binary
`node packages/cli/bin/run.js`, `dist` built from `0b83f06c8` (T-59, T-63, SDL guard fix).
Every regen: `generate back module --name=<bc>/<module> --force --noGraphQLTypes --no-review`.
Scope agreement unchanged: inventory 10 BCs, regenerate the 8 materialized, `support` and
`whatsapp` not applicable, `partner-address`/`legal-entity` not fabricated. No AC is ticked.

Baseline for this phase = tree at `f8c2cbed5` (dashboard pilot), verified there:
backend tests 255 suites / 2241 tests; `aurora-drizzle-schema.spec.ts` 37/37 (pins 14/18);
`tsc` EXIT 0 on 6586 files; `graphql:types` EXIT 0 with `graphql.ts` unchanged;
`hr:lint-barrels` EXIT 2 with 46 pre-existing findings (NOT green); `app.e2e` 1/1.

Diff direction in every table: `-` = current file, `+` = template proposal.
ADOPT = template form applied to the current file. KEEP = current text stays.

## 1. `biller` (13 modules)

Artifacts: logs `/tmp/t21-biller/logs/<module>.log`, proposal diffs `/tmp/t21-biller/diffs/`,
pre-regen snapshot of `blueprint/biller` in `/tmp/t21-biller/snap/`.

### 1.1 Step coverage

| Module | EXIT | `.origin` written | shared patches | `generated.` line | partial/error |
| --- | --- | --- | --- | --- | --- |
| billing-period, billing-run-error, billing-run-stage, charge, customer, device, invoice-line, invoice, remittance, service, transit | 0 | 1 each (`biller.seeder.ts`) | 0 | yes | none |
| billing-run | 0 | 12 | 0 | yes | none |
| tariff | 0 | 3 | 0 | yes | none |

26 `.origin` writes collapse to 14 unique files (13 modules propose the shared `biller.seeder.ts`).
Silent writes: none. Locks, `blueprint/biller/*.aurora.yaml` (no comment lines) and every
BC-scope file are unchanged (`git status` shows only the 14 untracked proposals).

Prediction (sha1 disk vs lock) was 17 files. The 3 without `.origin` are
`backend/src/@api/biller/biller.module.ts`, `backend/src/@app/biller/biller.seed.ts`,
`backend/src/@app/biller/index.ts`: all in `AVOID_OVERWRITING_FILES`
(`packages/cli/src/generator/domain/config.ts:45`), never rewritten; ts-morph wiring over them
reported 0 patches, so their registrations were already complete.

### 1.2 Per-file, per-hunk decisions

| File | Hunk | Content | Decision | Justification |
| --- | --- | --- | --- | --- |
| `backend/src/@api/biller/biller.seeder.ts` | 1 | drops `keyValues` import | KEEP | serves hunk 3 |
| same | 2 | drops `TOOLS_KEY_VALUE_SEEDER` import and injection | KEEP | serves hunk 3 |
| same | 3 | removes `keyValueSeeder.seedAll(keyValues, …)` | KEEP | functional: seeds the biller config keys at boot (`biller.seed.ts:571` `keyValues`); `value` excluded from `conflictUpdateFields` so operator-set values survive reboots (design D12) |
| `backend/src/@api/biller/billing-run/graphql/biller-billing-run.graphql` | 1 | hand-refined `launch(period, cycle)`, `retry(runId, customerId)`, `cancel(runId)` replaced by generic `payload: BillerUpdateBillingRunByIdInput` + `constraint` | KEEP | public contract of the control-plane mutations (design D13); these are not update-by-id operations (BR-BILLER-009, BR-BILLER-011) |
| `backend/src/@api/biller/billing-run/controllers/biller-launch-billing-run-billing-run.controller.ts` | 1 | drops MANUALLY MAINTAINED header; `@Auth('biller.billingRun.launch')` → `update`; import changes | KEEP | security: a distinct permission per control-plane endpoint |
| same | 2 | `{ period, cycle }` + `@CurrentAccount()` → generic DTO + client `constraint` | KEEP | security: `launchedByAccountId` comes from the principal, never the client (IDOR); BR-BILLER-012 freezes parameters at launch |
| `…/controllers/biller-cancel-billing-run-billing-run.controller.ts` | 1 | drops header; `@Auth('biller.billingRun.cancel')` → `update` | KEEP | distinct permission |
| same | 2 | `{ runId }` → generic DTO + `constraint` | KEEP | narrowed payload (design D13) |
| `…/controllers/biller-retry-billing-run-customer-billing-run.controller.ts` | 1 | drops header; `@Auth('biller.billingRun.retryCustomer')` → `update` | KEEP | distinct permission |
| same | 2 | `{ runId, customerId }` → generic DTO + `constraint` | KEEP | narrowed payload; BR-BILLER-011 retry keeps the run id |
| `…/resolvers/biller-launch-billing-run-billing-run.resolver.ts` | 1 | header, `@Auth` → `update`, `period`/`cycle`/`@CurrentAccount()` args → payload/constraint | KEEP | same as the launch controller |
| `…/resolvers/biller-cancel-billing-run-billing-run.resolver.ts` | 1 | header, `@Auth` → `update`, `runId` arg → payload/constraint | KEEP | same as the cancel controller |
| `…/resolvers/biller-retry-billing-run-customer-billing-run.resolver.ts` | 1 | header, `@Auth` → `update`, `runId`/`customerId` args → payload/constraint | KEEP | same as the retry controller |
| `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.ts` | 1 | 88 lines of implementation (period registration, parameter snapshot, BullMQ sync queue) → `TODO` scaffold returning `true` | KEEP | business logic: BR-BILLER-009, BR-BILLER-010, BR-BILLER-012 |
| `…/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts` | 1 | 104 lines (transactional rollback of periods, invoices, lines, remittances, charges) → scaffold | KEEP | business logic: BR-BILLER-009 period release |
| `…/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.ts` | 1 | 75 lines (error reset, stage counters, customer queue) → scaffold | KEEP | business logic: BR-BILLER-011 |
| `backend/src/@app/biller/billing-run/domain/index.ts` | 1 | removes the two hand-written type re-exports (`biller-billing-calculation.types`, `biller-billing-parameters.types`) | KEEP | functional: consumers import these types through the domain barrel |
| `backend/src/@app/biller/tariff/application/delete/biller-delete-tariff-by-id.handler.ts` | 1 | removes the deep leaf import of `BillerGetDevicesService` (with its circular-require comment) and `ConflictException` | KEEP | serves hunk 3; the leaf form avoids a barrel require cycle |
| same | 2 | removes `getDevicesService` injection | KEEP | serves hunk 3 |
| same | 3 | removes the "device still references the tariff" `ConflictException` guard | KEEP | BR-BILLER-007: every device bills against exactly one tariff; `tariffId` has no DB constraint (`avoidConstraint: true`) |
| `…/tariff/application/delete/biller-delete-tariffs.handler.ts` | 1 | removes leaf import, `BadRequestException`/`ConflictException`, and `assertNoBulkDeleteBypassKey` for `limit`/`offset`/`aggregation` | KEEP | security/data integrity: the repository delete ignores those keys, so a client could delete more rows than the guard checked |
| same | 2 | removes the bypass-key assertions and the batch device-reference guard | KEEP | BR-BILLER-007 on the batch path |

ADOPT count: 0. No equivalent (cosmetic) hunk exists in `biller`.

### 1.3 Result

All 14 proposals rejected file by file after evaluating every hunk. Zero `.origin` on disk.
Tree after reconciliation is byte-identical to `f8c2cbed5` (`git diff --quiet HEAD`).
`pnpm --filter aurora-back graphql:types` with no `.origin` on disk: EXIT 0, no tracked change.
Test/tsc/barrel/boot results equal the baseline by construction (identical tree); they were not
re-run for `biller` alone and are re-run after `reporting` on the combined tree.

Commit: empty marker commit (see §3) — no file changed.

## 2. `reporting` (2 modules: `report-category`, `report`)

Artifacts: logs `/tmp/t21-reporting/logs/`, proposal diffs as evaluated `/tmp/t21-reporting/diffs/`
(summary `/tmp/t21-reporting/summary.txt`), final recurring proposals
`/tmp/t21-reporting/final-diffs/`, Prettier outputs `/tmp/t21-reporting/prettier/`.
`report-favorite` is the pivot module of `report` (declared in `blueprint/reporting/report.aurora.yaml:190-192`);
it has no YAML of its own and is emitted by the `report` regen. `blueprint/reporting/*.aurora.yaml` have no comment lines.

### 2.1 Step coverage

| Module | EXIT | `.origin` | shared patches | `generated.` | partial |
| --- | --- | --- | --- | --- | --- |
| report-category | 0 | 13 | 0 | yes | none |
| report (incl. pivot `report-favorite`) | 0 | 54 | 1 (`reporting.seed.ts`) | yes | none |

67 writes → 65 unique files (prediction: 65). Silent writes: only the seed patch (§2.3). Locks and YAML unchanged.

### 2.2 Decision rule applied to equivalent hunks

A hunk is ADOPT only when the result is behaviourally identical:
- `return await repo.x(...)` → `const v = await repo.x(...); return v;` (async method, no try/catch);
- import specifier order, key order in an object literal, position of `export const` arrays in a barrel;
- whitespace/line breaking. For `.graphql`/`.ts` formatting hunks, `prettier --stdin-filepath` on the
  current file produced exactly the template's formatting hunk (backend Prettier config), and every
  changed file passes `prettier --check`.

Everything else (auth scoping, permissions, business rules, custom types, error semantics, column names,
identity) is KEEP.

### 2.3 Seed patch (no `.origin`) — open decision, reverted

`[FILE PATCHED]` `backend/src/@app/reporting/reporting.seed.ts`: appends
`/* #region reporting.reportFavorite */` with 6 permissions (`access/get/create/update/upsert/delete`, `roleIds: []`).
Evidence: no duplicate names; these names never existed in any commit (`git log -S 'reporting.reportFavorite.access'` empty);
the pivot controllers registered in `reporting.module.ts:56,71` already require them via `@Auth('reporting.reportFavorite.*')`
since `2baab7166` (2026-06-30); the frontend uses only `toggle-report-favorite` (`reporting.report.get`).
Decision: KEEP CURRENT (reverted with `git checkout`, recurs on every regen). Reason: adopting adds rows to the IAM
permission catalog (security surface) — a functional change, not template-drift equivalence. Open for the coordinators.

### 2.4 Per-file, per-hunk decisions

Paths relative to `backend/src/`.

**Fully adopted (18 files, `catalyst origin accept <file>` after evaluating every hunk):**

| File | Hunks | Content | Decision |
| --- | --- | --- | --- |
| `@app/reporting/report-category/application/find/reporting-find-report-category-by-id.service.ts` | 1 | return shape | ADOPT |
| `@app/reporting/report-category/application/find/reporting-find-report-category.service.ts` | 1 | return shape | ADOPT |
| `@app/reporting/report-category/application/get/reporting-get-report-categories.service.ts` | 1 | return shape | ADOPT |
| `@app/reporting/report-category/application/paginate/reporting-paginate-report-categories.service.ts` | 1 | return shape | ADOPT |
| `@app/reporting/report-favorite/application/find/reporting-find-report-favorite-by-id.service.ts` | 2 | return shape (split over 2 hunks; `findArguments` with `accountId` unchanged) | ADOPT |
| `@app/reporting/report-favorite/application/find/reporting-find-report-favorite.service.ts` | 1 | return shape | ADOPT |
| `@app/reporting/report-favorite/application/get/reporting-get-reports-favorites.service.ts` | 1 | return shape | ADOPT |
| `@app/reporting/report-favorite/application/paginate/reporting-paginate-reports-favorites.service.ts` | 1 | return shape | ADOPT |
| `@app/reporting/report/application/find/reporting-find-report-by-id.service.ts` | 1 | return shape | ADOPT |
| `@app/reporting/report/application/find/reporting-find-report.service.ts` | 1 | return shape | ADOPT |
| `@app/reporting/report/application/get/reporting-get-reports.service.ts` | 1 | return shape | ADOPT |
| `@app/reporting/report/application/paginate/reporting-paginate-reports.service.ts` | 1 | return shape | ADOPT |
| `@app/reporting/report/application/update/reporting-update-report-by-id.handler.ts` | 1 | removes a blank line after `Obj.diffAtomic` | ADOPT |
| `@api/reporting/report-category/controllers/reporting-paginate-report-categories.controller.ts` | 1 | `Pagination, QueryStatement` specifier order | ADOPT |
| `@api/reporting/report/controllers/reporting-paginate-reports.controller.ts` | 1 | same | ADOPT |
| `@api/reporting/report-category/graphql/reporting-report-category.graphql` | 1 | `reportingFindReportCategoryById(id, constraint)` on one line | ADOPT |
| `@app/reporting/report-category/index.ts` | 2 | moves `ReportingReportCategoryHandlers`/`Services` arrays (identical content) to the end | ADOPT |
| `@app/reporting/report-favorite/index.ts` | 2 | same move for `ReportingReportFavorite*` arrays | ADOPT |

**Mixed files (equivalent parts hand-applied, then `reject`):**

| File | Hunk | Content | Decision | Justification |
| --- | --- | --- | --- | --- |
| `@app/reporting/report/index.ts` | 1 | drops `ExecuteReportInput`/`ToggleReportFavoriteInput` type imports and the `ReportingUpdateReportExecutionCacheHandler` import | KEEP | hand-written handler and input types consumed by transports and specs |
| same | 1 (part) | moves `ReportingReportHandlers`/`Services` arrays to the end | ADOPT | identical content, position only |
| same | 2 | drops `ExecuteReportInput` re-export | KEEP | public type of the execute transport |
| same | 3 | drops `ReportingUpdateReportExecutionCacheHandler`, `ToggleReportFavoriteInput` re-exports (+ array insertion = ADOPT part) | KEEP / ADOPT | as hunk 1 |
| `@app/reporting/report-category/application/update/reporting-update-report-category-by-id.handler.ts` | 1 | drops `reportingAssertValidColor` import | KEEP | BR-REPORT-CATEGORY-001 (#rrggbb) |
| same | 2 | drops the color assertion | KEEP | BR-REPORT-CATEGORY-001: core-back varchar ignores `rules.pattern` |
| same | 3 | removes blank line after `Obj.diffAtomic` | ADOPT | whitespace |
| `@app/reporting/report-category/infrastructure/drizzle/reporting-drizzle-report-category.schema.ts` | 1 (part) | `.generatedByDefaultAsIdentity()` on `row_id` | KEEP | read-only DB: `reporting_report_category.row_id is_identity=NO`, default `nextval(...)`; baseline migration `"row_id" bigint NOT NULL` (`20260705093120_baseline/migration.sql:300`); adopting forces an unjustified migration |
| same | 1 (part) | index array split over lines | ADOPT | Prettier output, identical AST |
| `@api/reporting/report-favorite/graphql/reporting-report-favorite.graphql` | 1 | adds `accountId: ID` to `reportingFindReportFavoriteById` | KEEP | BR-REPORT-FAVORITE-001: accountId never client-supplied (IDOR) |
| same | 2 | `reportingPaginateReportsFavorites` args on separate lines | ADOPT | Prettier output |
| same | 3 | adds `accountId: ID!` to `reportingDeleteReportFavoriteById` | KEEP | BR-REPORT-FAVORITE-001 |
| `@api/reporting/report/graphql/reporting-report.graphql` | 1 | removes `ReportingExecuteReportInput`, `ReportingColumnMeta`, `ReportingResultMeta`, `ReportingReportResult` and catalog types; generic signatures | KEEP | public contract of execute/catalog (report engine) |
| same | 1 (part) / 2 (part) | `reportingGetReports`, `reportingDeleteReports` args on separate lines | ADOPT | Prettier output |
| same | 2 | `reportingExecuteReportReport(payload: ReportingExecuteReportInput!): ReportingReportResult!` → generic `ReportingUpdateReportByIdInput` + `Boolean!` | KEEP | custom execute contract. Note: Prettier also put the kept signature on one line (formatting only, required for `prettier --check`) |
| `@api/reporting/reporting.seeder.ts` | 1 | drops seed-categories service / system-report loader imports and `reportCategories` | KEEP | functional seeding (insert-only categories, system report loader, design D2) |
| same | 2 (part) | removes `#region customizations` injections and seeding calls | KEEP | same |
| same | 2 (part) | `conflictTarget` before `conflictUpdateFields` (x2) | ADOPT | equivalent object literal |

**Fully kept (rejected after evaluating every hunk):**

| File(s) | Hunks | Content | Decision | Justification |
| --- | --- | --- | --- | --- |
| `@api/reporting/report-favorite/controllers/*` (9 files: create, create-batch, delete-by-id, delete, find-by-id, find, get, paginate, update-by-id) | 2 or 3 each | removes MANUALLY MAINTAINED header, `@CurrentAccount()` and its forwarding to `handlerMeta`; delete-by-id and find-by-id also restore `/:accountId` route params | KEEP | BR-REPORT-FAVORITE-001 (blocking): accountId from JWT; route `:accountId` is the IDOR the fix removed; without `currentAccount` the fail-closed guard rejects every call |
| `@api/reporting/report-favorite/resolvers/*` (9 files) | 2 each | same removal; delete-by-id and find-by-id add `@Args('accountId')`; import line collapses only as a consequence of removing `IamAccount` | KEEP | same rule |
| `@app/reporting/report-favorite/application/**/*.handler.ts` (9 handlers) | 2 each | header marker `(scaffold — hand-written logic applied)` + IDOR rationale removed; removes `UnauthorizedException` guard, `accountId` from `handlerMeta.currentAccount`, `Operator.and` scoping of `where`; update/delete/find-by-id take client `accountId` | KEEP | BR-REPORT-FAVORITE-001 cases 1-5, covered by the handler specs listed in the rule |
| `@app/reporting/report-category/domain/reporting-report-category.field-schema.ts` | 1 | removes BR comment on `color` | KEEP | records that the pattern is enforced in handlers, not by the field schema |
| `@app/reporting/report-category/application/create/reporting-create-report-category.handler.ts` | 2 | removes `reportingAssertValidColor` import and call | KEEP | BR-REPORT-CATEGORY-001 |
| `@app/reporting/report-category/application/update/reporting-update-report-categories.handler.ts` | 2 | same for bulk update | KEEP | BR-REPORT-CATEGORY-001 |
| `@app/reporting/report/infrastructure/drizzle/reporting-drizzle-report.schema.ts` | 1 | identity on `row_id` | KEEP | `reporting_report.row_id is_identity=NO`, baseline `bigint NOT NULL` (`migration.sql:317`) |
| `@app/reporting/report/infrastructure/drizzle/reporting-drizzle-report.repository.ts` | 1 | pivot insert uses `favoriteId` column; adds `throw error` in catch | KEEP | the pivot column is `account_id` (comment + schema); `favoriteId` breaks the write. Rethrow changes error semantics (not equivalent) |
| same | 2 | same rename in the update diff; adds `throw error` | KEEP | same |
| `@api/reporting/report/controllers/reporting-execute-report-report.controller.ts` | 3 | header, `@Auth('reporting.report.get')` → `update`, `ExecuteReportInput` → generic DTO, drops `@CurrentAccount()`, response type | KEEP | execute is a read gated by the seeded read permission; principal needed by the handler |
| `@api/reporting/report/controllers/reporting-get-reporting-catalog-report.controller.ts` | 2 | header, drops `@CurrentAccount()`/`@Auditing()`, response type `Array` → DTO | KEEP | catalog permission/tenant/visibility filters need the principal |
| `@api/reporting/report/controllers/reporting-toggle-report-favorite-report.controller.ts` | 2 | header, `@Auth` get → update, generic DTO, drops `@CurrentAccount()` | KEEP | BR-REPORT-FAVORITE-001 cases 6-8 (toggle scoped by account) |
| `@api/reporting/report/resolvers/reporting-execute-report-report.resolver.ts` | 1 | same as the execute controller | KEEP | same |
| `@api/reporting/report/resolvers/reporting-get-reporting-catalog-report.resolver.ts` | 2 | same as the catalog controller | KEEP | same |
| `@api/reporting/report/resolvers/reporting-toggle-report-favorite-report.resolver.ts` | 1 | same as the toggle controller | KEEP | same |
| `@app/reporting/report/application/execute-report/reporting-execute-report-report.handler.ts` | 1 | 78-line implementation → `TODO` scaffold returning `true` | KEEP | report engine execution |
| `@app/reporting/report/application/get-reporting-catalog/reporting-get-reporting-catalog-report.handler.ts` | 1 | 109 lines → scaffold returning `[]` | KEEP | catalog with permission/tenant/visibility filtering |
| `@app/reporting/report/application/toggle-report-favorite/reporting-toggle-report-favorite-report.handler.ts` | 1 | 64 lines → scaffold | KEEP | BR-REPORT-FAVORITE-001 |

### 2.5 Idempotence and coverage

Second pass over both modules after reconciliation: EXIT 0, no partial emission; the seed patch recurred and was
reverted again; tracked diff byte-identical before/after (`cmp`); 47 recurring proposals = exactly the 47 rejected
files; the 18 fully adopted files no longer produce proposals. All 47 rejected file by file; 0 `.origin` on disk.

### 2.6 Verification against baseline

| Check | Baseline (`f8c2cbed5`) | `reporting` tree |
| --- | --- | --- |
| `pnpm --filter aurora-back test` | 255 / 2241 passed | 255 / 2241 passed |
| `aurora-drizzle-schema.spec.ts` | 37/37 | 37/37 (no relation/schema change) |
| `npx tsc --noEmit -p tsconfig.json --incremental false` | EXIT 0, 6586 files | EXIT 0, 6586 files |
| `graphql:types` (0 `.origin`) | EXIT 0, `graphql.ts` unchanged | EXIT 0, `graphql.ts` unchanged |
| `pnpm hr:lint-barrels` | EXIT 2, 46 pre-existing findings | EXIT 2, identical 46 findings (sorted diff empty) — NOT green |
| `prettier --check` on the 24 changed files | — | all pass |
| `app.e2e` boot probe | 1/1 | 1/1 |

Security surface: no `@Auth`, guard, permission or scoping line changed (all such hunks KEEP; seed patch reverted),
so the security-review gate does not fire.

## 3. Decision on `reporting.reportFavorite.*` (coordinators, 2026-09-13): KEEP, rejected explicitly

Decision: the six permissions the generator appends to `backend/src/@app/reporting/reporting.seed.ts`
are NOT adopted. Template drift does not enlarge the IAM permission catalog, and no new endpoint is enabled.

History and rule evidence:
- `git log -S 'reporting.reportFavorite.access'` is empty: the names were never seeded in any commit.
- The pivot transports require them through `@Auth('reporting.reportFavorite.*')` since `2baab7166`
  (2026-06-30). Without seeded rows no role can hold them, so those generic endpoints stay unreachable
  (fail-closed).
- The approved favourite flow is `reportingToggleReportFavoriteReport`, gated by `reporting.report.get`
  and scoped to the JWT account by BR-REPORT-FAVORITE-001 (cases 6-8). It is the only one the frontend
  calls (`frontend/src/app/domains/admin/apps/reporting/report-catalog/data-access/toggle-favorite.graphql.ts`);
  no route or navigation entry references the `report-favorite` pivot UI.
- Current evidence of a failure in the approved flow: none. `reporting-toggle-report-favorite-report.handler.spec.ts`
  7/7 passed on the reconciled tree; backend suite 2241/2241; `app.e2e` 1/1.
- No task is created: there is no demonstrated incident.

Recurrence (measured, not assumed): comparing `@Auth` names with each BC's own seed
(`rg "@Auth('…')"` in `@api/<bc>` vs `name:` in `<bc>.seed.ts`):
- `iam`: `iam.permissionRole.*`, `iam.roleAccount.*`, `iam.tenantAccount.*` (12 names) missing.
- `o-auth`: `oAuth.applicationClient.*` (4 names) missing.
- `hub`, `production-planning`, `business-partner-portal`: none missing.
The same KEEP rule applies if the seed patch appears there; it is a known decision and blocks nothing.
