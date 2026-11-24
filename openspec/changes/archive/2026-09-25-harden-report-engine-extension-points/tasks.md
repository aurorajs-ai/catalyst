TDD is mandatory (Complex tier): inside every group the failing-test task comes first and must be
seen failing before the implementation task starts. Runners:

- Backend (from the repo root): `pnpm --filter aurora-back test -- src/@aurora/modules/report-engine/ src/@app/reporting/`
  — scope it further to the file under test while iterating.
- Frontend (from `frontend/`): `npx ng test --include=<glob> --watch=false`.

Vitest does not type-check: `tsc` runs in group 10, after every contract has moved.

## 1. Engine types and cube registration

- [x] 1.1 Write failing tests in `report-cube.validator.spec.ts`: a cube with `tenantColumns: {}` registers; a cube with an entry only for the primary alias registers; colliding keys across dimensions/measures/filters throw naming the key; a ratio whose numerator/denominator is missing or is itself a ratio throws naming the ratio; a `CubeFilter` whose operator does not accept its target kind throws; a `dateRange` filter without `within` throws. Replace the two "missing tenantColumns entry" tests (they encode the derogated BR-REPORT-001 case 8). Verify: the new tests fail.
- [x] 1.2 In `report-cube.types.ts` add `REPORT_FILTER_OPERATOR` (importing `WHERE_OPERATOR` from `@aurorajs.dev/core-back`), `ReportFilterValue`, `ReportFilter`, `ReportSort`, `ReportPagination`, `ExecuteReportParams` without `params`, `REPORT_FILTER_WIDGET`, `REPORT_FILTER_WIDGET_OPERATOR`, `ReportFilterTarget`, `CubeFilter`, `CubeAggregateMeasure`/`CubeRatioMeasure`/`CubeMeasure`, `ReportCube.filters?`; remove `ColumnFilter`, `SortingState`, `PaginationInput`, `TimeGrain`, `TIME_GRAIN`, `CubeDimension.timeGrains`, `ReportCube.displayName`; update the barrel `index.ts` (design D3/D4/D7/D9). Verify: no remaining reference with `rg -n "ColumnFilter|SortingState|PaginationInput|timeGrains|TIME_GRAIN|displayName" backend/src/@aurora/modules/report-engine`.
- [x] 1.3 Rewrite `validateCubeRegistration`: drop the per-alias tenant loop, add key uniqueness, ratio reference checks, `CubeFilter` operator/target/widget checks; keep the `systemReports` checks. Verify: 1.1 tests pass.

## 2. Operator registry, filter compiler, selection validation, merge

- [x] 2.1 Write failing tests `report-filter-operators.spec.ts`: `eq` accepts exactly one of `text`/`number`/`boolean` and compiles `(<sql>) = $k`; `gte` accepts only a finite `number`; `within` accepts `from`+`to` ISO instants with offset, rejects `'2026-09-01'`, compiles `(<start>) >= $k_from AND (<end>) < $k_to`; a value containing SQL never appears in the SQL text. Verify: tests fail (module missing).
- [x] 2.2 Implement `report-filter-operators.ts` (`REPORT_FILTER_OPERATORS: Record<ReportFilterOperator, ReportFilterOperatorEntry>`, `DIMENSION_FILTER_OPERATORS`, `MEASURE_FILTER_OPERATORS`) per design D5. Verify: 2.1 passes.
- [x] 2.3 Write failing tests in `report-selection.validator.spec.ts`: filter id on a declared filter accepted; operator not allowed for its target rejected; invalid value rejected naming the filter id; duplicate filter ids rejected; sort on an unselected dimension rejected; sort on an unselected measure accepted. Verify: tests fail.
- [x] 2.4 Extend `validateReportSelection` to the rules of spec "Cube instance (selection) validated against whitelist", delegating value checks to the registry. Verify: 2.3 passes and the existing validator tests still pass.
- [x] 2.5 Write failing tests `report-selection.merge.spec.ts`: runtime filter replaces the stored one with the same id; stored filters with other ids kept; non-empty runtime sort replaces stored sort; empty/absent runtime sort keeps it; dimensions/measures untouched. Verify: tests fail.
- [x] 2.6 Implement `mergeRuntimeIntoSelection` in `report-selection.merge.ts` (design D2). Verify: 2.5 passes.
- [x] 2.7 Write failing tests `report-filter.compiler.spec.ts`: dimension filter → `where` (also for an unselected dimension); declared filter → `where` with its interval predicate; measure filter → `having` with the compiled measure expression; bind keys unique per position. Verify: tests fail.
- [x] 2.8 Implement `compileReportFilters` in `report-filter.compiler.ts` (design D6). Verify: 2.7 passes.

## 3. Measure kinds

- [x] 3.1 Write failing tests: `report-query.builder.spec.ts` — a ratio renders `(<num>)::numeric / NULLIF((<den>)::numeric, 0) AS "<key>"` without selecting its bases, an aggregate still renders `FN(expr)`, ORDER BY on a ratio uses the ratio expression, tie-breaker is the first selected dimension; `report-cardinality.guard.spec.ts` — an unsafe base makes the ratio unsafe (error names the ratio), a measure used only by a filter or by the sort is checked. Verify: tests fail.
- [x] 3.2 Add `compileMeasureExpression` to the builder module, use it in SELECT, and move `buildOrderBy` from `ServerMode` into the builder using it. Verify: builder tests pass.
- [x] 3.3 Update `checkCardinality` to iterate measures referenced by selection ∪ filters ∪ sort and to resolve ratios through their base measures. Verify: guard tests pass.

## 4. One compilation path in both result modes

- [x] 4.1 Write failing tests: `client-mode.spec.ts` — the capped query carries the compiled `where`/`having`/`orderBy`; `server-mode.spec.ts` — COUNT and data queries carry identical predicates and binds; `execute-report.service.spec.ts` — the service merges stored + runtime values before validation, a stored default sort applies in client mode, the same inputs produce the same predicates in both modes, `tenantColumns: {}` with non-empty `dTenants` executes with no tenant predicate, empty `dTenants` still throws. Verify: tests fail.
- [x] 4.2 Refactor `ExecuteReportService` (merge → validate → cardinality → tenant → `compileReportFilters` → dispatch) and both result modes to receive the compiled plan; delete `ServerMode.routeFilters`; drop `params`. Verify: the whole engine suite passes with `pnpm --filter aurora-back test -- src/@aurora/modules/report-engine/`.

## 5. Execute by report instance (reporting BC + GraphQL input)

- [x] 5.1 Write failing tests `reporting-is-report-visible.function.spec.ts`: global row visible; tenant-A row visible to `['tenant-A']`, hidden to `['tenant-B']`; system row visible to any account; private row visible only to its owner. Verify: tests fail.
- [x] 5.2 Implement `@app/reporting/report/shared/functions/reporting-is-report-visible.function.ts` + `index.ts` sub-barrel (design D2); switch the catalog handler's inline tenant/visibility filter to it. Verify: 5.1 passes and `reporting-get-reporting-catalog-report.handler.spec.ts` still passes.
- [x] 5.3 Write failing tests in `reporting-execute-report-report.handler.spec.ts`: visible report executes with its stored `definitionKey` + `selection` and the runtime filters/sort/pagination; missing id and invisible row both throw the same `NotFoundException` and the engine is not called; no account → `UnauthorizedException`; the cache update is dispatched with `{ reportId, rowCount }` and not awaited. Update `reporting-update-report-execution-cache.handler.spec.ts` to the by-id input. Verify: tests fail.
- [x] 5.4 Implement the handler (`main(payload, handlerMeta)`, `toExecuteReportInput` mapper, `REPORTING_FIND_REPORT_BY_ID_SERVICE` binding in `reporting.module.ts`) and the by-id cache handler. Verify: 5.3 passes.
- [x] 5.5 Edit `backend/src/@api/reporting/report/graphql/reporting-report.graphql`: add the enums and inputs of design D3, replace `ReportingExecuteReportInput`, remove the JSON fields and their comments. Run `pnpm --filter aurora-back graphql:types`. Verify: `backend/src/@api/graphql.ts` contains `reportId` in `ReportingExecuteReportInput` and no `JSON` field in it (diff inspection).
- [x] 5.6 Update the execute resolver and REST controller: payload typed from `@api/graphql.js`, controller drops `@Body('constraint')`, both call `handler.main(payload, handlerMeta)`; refresh their MANUALLY MAINTAINED headers. Verify: `pnpm --filter aurora-back test -- src/@app/reporting/` passes.

## 6. Catalog: resultMode and filterDescriptors

- [x] 6.1 Write failing tests in `reporting-get-reporting-catalog-report.handler.spec.ts`: each row carries its cube's `resultMode`; `filterDescriptors` mirror the cube's declared filters in order (empty when none); a row is listed without any cube-registration filter. Verify: tests fail.
- [x] 6.2 Implement in the catalog handler (design D8) and add `ReportingReportFilterDescriptor` + `ReportingCatalogReport` to the SDL, switching the catalog query's return type; run `pnpm --filter aurora-back graphql:types`. Verify: 6.1 passes and `@api/graphql.ts` exposes `ReportingCatalogReport`.

- [x] 6.3 Write failing tests in `reporting-system-report-loader.service.spec.ts`: a user report (`isSystem = false`) whose `definitionKey` has no registered cube is deleted after its favorites, by id, with one `[SystemReportLoad]` log line naming key and id; the same for a system orphan; a user report of a registered cube is untouched; with zero registered cubes every row is deleted; branch (b) name-based system cleanup unchanged; a cleanup failure is logged and does not throw. Verify: the new tests fail.
- [x] 6.4 Widen the loader's cleanup per design D12 (query all rows for branch (a), delete favorites then row by id, per-row log, cleanup before the no-cubes early return, rename to `deleteOrphanReports`) and update its header comment. Verify: 6.3 passes and `pnpm --filter aurora-back test -- src/@app/reporting/shared/` is green.

## 7. Frontend contract, viewer and date range

- [x] 7.1 Write failing test `frontend/src/@aurora/modules/report-viewer/report-date-range.spec.ts`: `from` = local start of the picked day, `to` = local start of the next day (expectations built with `new Date(y, m, d)`), one case under `TZ=Europe/Madrid` producing `2026-08-31T22:00:00.000Z` / `2026-09-07T22:00:00.000Z`, month/year rollover of `to`. Verify with `npx ng test --include='src/@aurora/modules/report-viewer/**/*.spec.ts' --watch=false`: fails.
- [x] 7.2 Implement `report-date-range.ts`; update `report-viewer.types.ts` (mirror `ReportFilter`, `ReportFilterValue`, `ReportFilterOperator`, `ReportSort`; `FilterDescriptor` = `{ id, label, widget, operators }`; widget union `'dateRange'`; remove `AppliedFilters`, `options`, `ReportDefinition.selection`) and the barrel. Verify: 7.1 passes.
- [x] 7.3 Write failing tests in `report-filter-form.spec.ts` (one control per `dateRange` descriptor; emits `ReportFilter[]` with `within` and converted instants; incomplete range emits nothing) and `report-fetch-adapter.spec.ts` (default params `filters: []`, `sort: []`). Verify: tests fail.
- [x] 7.4 Update `ReportFilterFormComponent` (remove `text`/`select` branches) and `ReportFetchAdapter` / `ExecuteReportParams`. Verify: 7.3 passes.
- [x] 7.5 Update the GraphQL documents (`execute-report.graphql.ts` unchanged operation name; `report-catalog.graphql.ts` selects `resultMode` and `filterDescriptors { id label widget operators }`, drops `selection`) and run `pnpm --filter aurora-front graphql:types`. Verify: `frontend/src/app/aurora.types.ts` contains `ReportingCatalogReport` and the new `ReportingExecuteReportInput`.
- [x] 7.6 Write failing tests in `execute-report.mappers.spec`/`execute-report.fetcher.spec.ts` (payload is `{ reportId, filters, sort, pagination }` typed as the generated input, operator mapped to the generated enum) and `report-catalog.mappers.spec.ts` (`resultMode` and `filterDescriptors` copied from the wire, no hardcoded `'client'`). Verify with `npx ng test --include='src/app/domains/admin/apps/reporting/**/*.spec.ts' --watch=false`: tests fail.
- [x] 7.7 Implement the mappers and fetcher. Verify: 7.6 passes.
- [x] 7.8 Write failing tests in `report-viewer.component.spec.ts`: server mode forwards `binding.state().sorting` as `sort` (no `rowId`) and the applied filters on page change; client mode re-executes on Apply; mode follows `report.resultMode`. Verify: tests fail.
- [x] 7.9 Implement the viewer changes (applied-filters signal, paginate callback reads the binding's sorting state). Verify: 7.8 and the whole reporting frontend suite pass.

## 8. Cube migration

- [x] 8.1 Migrate `accounts-by-role.cube.ts`: `kind: 'aggregate'` on `total_accounts`, remove `displayName` and the `ra`/`r` tenant entries (only `iam_account` carries `d_tenants`), update the header comment, keep the system report name `Cuentas por rol`. Update any spec fixture that still builds cubes in the old shape. Verify: `pnpm --filter aurora-back test -- src/@aurora/modules/report-engine/ src/@app/reporting/` passes.

## 9. Docs, skill and rules

- [x] 9.1 Fix `blueprint/reporting/CONTEXT.md`: raw `pg` read-only pool (not Sequelize), optional `tenantColumns` in the D1-bis section, execution by report id. Verify: `rg -n "Sequelize" blueprint/reporting/CONTEXT.md` returns only historical operator notes, if any.
- [x] 9.2 Rewrite `.claude/skills/catalyst-report-creator/SKILL.md` and `references/cube-authoring.md` to the new contract: tenant rule ("declare an entry for every table that HAS a tenant column, verified in the owning BC's model"), measure kinds with the ratio casts, declared filters, operator table (`eq`/`gte`/`within`, how to add one), `dateRange` semantics incl. NULL `end_at`, execute by id, new selection filter shape in Path A; drop `timeGrains`/`displayName` and the obsolete gotchas. Verify: `rg -n "timeGrains|displayName|HAVING >=" .claude/skills/catalyst-report-creator` returns nothing.
- [x] 9.3 Invoke `catalyst-update-skill-registry` to regenerate `.claude/skills/REGISTRY.md`. Verify: the registry entry for `catalyst-report-creator` reflects the edited skill and `git diff --stat .claude/skills/REGISTRY.md` shows the regeneration. (Verified via the skill's own scan: name/description/trigger unchanged, so no textual diff was needed; entry count 40 == SKILL.md count 40.)
- [ ] 9.4 (Optional, deferred) Add `@rule` JSDoc citations for the replacement rules once `/business-rules:promote` has assigned their ids (scoper, validator, registry, execute handler, loader cleanup) — happens after `/opsx:archive` (group 11), not in this implementation pass.

## 10. Single cube registry, cube location and verification-gate fixes

Added after the first verification pass (owner decisions N1–N3, gate findings F1–F8). The gates of
group 11 re-run in full after this group. Each implementation item is preceded by its failing test.

### 10A. Single registry with per-BC contributions (N1, design D13)

- [x] 10.1 Write failing tests in `report-engine.module.spec.ts` / `report-registry.spec.ts`: a `TestingModule` importing `ReportEngineModule.forRoot()` in module A and `ReportEngineModule.forFeature([cubeX])` in an unrelated module B resolves ONE `ReportRegistry` whose `findByKey(cubeX.key)` returns cubeX; `ExecuteReportService` executes cubeX; two contributions (from different modules) declaring the same cube key make the boot throw naming the key; `forFeature` alone provides no `ReportRegistry`/`ExecuteReportService`/pool. Verify: tests fail.
- [x] 10.2 Implement `ReportCubeContribution` (marker class holding the cube array), `ReportEngineModule.forFeature(cubes)` (validates each cube, provides only the contribution), `ReportEngineModule.forRoot()` (imports `DiscoveryModule`; provides and exports registry, `ExecuteReportService`, preflight, pool, builder, scoper, modes), and `ReportRegistry.onModuleInit` collecting every provider whose instance is a `ReportCubeContribution`, then running the union checks. Remove the `AURORA_REPORT` token and its barrel exports. No `@Global()`. Verify: 10.1 passes.
- [x] 10.3 Write failing tests in `reporting-system-report-loader.service.spec.ts`: the loader reads cubes from `ReportRegistry.listAll()` (not a per-module token); rows of a cube contributed from another module are seeded and NOT deleted as orphans. Verify: tests fail.
- [x] 10.4 Switch the loader to inject `ReportRegistry`; `reporting.module.ts` imports `ReportEngineModule.forRoot()` (update its MANUALLY MAINTAINED header and the `REPORT_REGISTRY`/`EXECUTE_REPORT_SERVICE` bindings). Verify: 10.3 passes and `pnpm --filter aurora-back test -- src/@app/reporting/` is green.

### 10B. Cube location convention (N2, design D14)

- [x] 10.5 Move `accounts-by-role.cube.ts` to `backend/src/@app/iam/shared/cubes/accounts-by-role.cube.ts` with `shared/cubes/index.ts`, re-exported from `@app/iam/shared/index.ts` (two-barrel rule). Keep `key: 'reporting.iam.accounts-by-role'` and the system report name unchanged. Delete `@app/reporting/report/infrastructure/cubes/`. Verify: `rg -n "infrastructure/cubes" backend/src` returns nothing.
- [x] 10.6 Register it with `ReportEngineModule.forFeature([accountsByRoleCube])` in `backend/src/@api/iam/iam.module.ts` (generated: add a `MANUALLY MAINTAINED — re-apply after regen` block to its header naming the import and the `forFeature` line) and remove the cube from `reporting.module.ts`. Verify: boot smoke in 11.3 logs no `Deleted orphan report` line for `reporting.iam.accounts-by-role`, and a test module mirroring the two real modules resolves the cube (covered by 10.1's pattern with the real cube).

### 10C. Gate findings

- [x] 10.7 (F1) Write a failing test in `reporting-execute-report.mapper.spec.ts`: mapping a `within` filter yields a value whose `Object.keys` are exactly `['from', 'to']` (`toStrictEqual`), and the mapped value passes `REPORT_FILTER_OPERATORS.within.assertValue`; same for `eq` with only `boolean`. Verify: fails today.
- [x] 10.8 (F1) Fix the mapper to copy only the value fields that are present (not `undefined`/`null`). Verify: 10.7 passes.
- [x] 10.9 (F2) Write failing tests in `reporting-execute-report-report.handler.spec.ts`: executing a row with `tenantId = null` dispatches NO cache update; a row with a tenant dispatches `{ reportId, rowCount }`. Verify: fails today.
- [x] 10.10 (F2) Implement in the execute handler: dispatch the cache update only when `report.tenantId != null`. Verify: 10.9 passes.
- [x] 10.11 (F3) Write failing tests: catalog handler spec — no row is kept "because its cube is unregistered" (remove the case pinned at `reporting-get-reporting-catalog-report.handler.spec.ts:410`) and `resultMode` is read from the cube with no default; frontend `report-catalog.mappers.spec.ts` — `resultMode` is copied as received. Verify: fail today.
- [x] 10.12 (F3) Remove the nets: catalog handler `cube?.resultMode ?? 'client'` and the permission filter's keep-if-unregistered branch; frontend `report-catalog.mappers.ts` and `report-viewer.component.ts` defaults to `'client'`; make `resultMode` required in the types so the compiler enforces it. Verify: 10.11 passes and `tsc` (11.1) is clean.
- [x] 10.13 (F4) Write a failing test in `report-query.builder.spec.ts`: a selection with zero dimensions and a sort on a measure yields `ORDER BY <measure> <dir>` with no dimension term; zero dimensions and no sort yields no `ORDER BY`; the test fails if `cube.dimensions[0]` is used. Verify: fails today.
- [x] 10.14 (F4) Fix the tie-breaker per design D6 (only the first SELECTED dimension; none when the selection has no dimensions). Verify: 10.13 passes.
- [x] 10.15 (F5) Strengthen tests so they assert what the spec says: missing and invisible report produce the SAME not-found message (compare messages); the handler forwards `dPermissions.all` as `permissions` (assert the engine call argument); the scoper with primary + two joins and ONE `tenantColumns` entry emits exactly one predicate; a `systemReports` filter with a disallowed operator fails registration; the viewer asserts `pagination.page === 2` on refetch and page reset to 1 on sort change and on Apply; the Madrid date-range case asserts unconditionally (run under `TZ=Europe/Madrid` via the spec setup, or compute the expectation from the fixed `+02:00` offset — no `if` that skips). Verify: each strengthened test fails when its logic is broken locally, then passes.
- [x] 10.16 (F7) Write/adjust handler tests typed with `ReportingReport` from `@api/graphql.js`, then replace every `as any` on the report row in the execute handler (:89, :96-97, :113) and the catalog handler (:99-138) with the canonical type; narrow only `selection` (a `JSON` field) with a local assertion to `ReportSelection` (HR-ACL-001 case 2). Verify: `rg -n "as any" <both handler files>` returns nothing and the suites pass.
- [x] 10.17 (F8) Restore the `mapGqlResultToFE` cases in `execute-report.mappers.spec.ts`: null `unit` → `undefined`, null `label` → `undefined`, server-mode `meta`, null `meta.total`, too-large sentinel, `display` passthrough, dimension/measure role mapping. Verify: `npx ng test --include='src/app/domains/admin/apps/reporting/**/*.spec.ts' --watch=false` is green and each case fails if its mapping line is removed.
- [x] 10.18 (F6) Fix stale docs: header of `frontend/.../report-catalog/data-access/execute-report.graphql.ts` (describe `reportId` + typed inputs), `report-tenant.scoper.ts:21-22` ("one predicate per DECLARED entry"), `report-cube.types.ts:367` (drop "Also a key in tenantColumns"). Verify: `rg -n "definitionKey|selection: JSON" frontend/src/app/domains/admin/apps/reporting/report-catalog/data-access/execute-report.graphql.ts` returns nothing.

### 10D. Harness docs (N3)

- [x] 10.19 Update `.claude/skills/catalyst-report-creator/SKILL.md` and `references/cube-authoring.md`: cube location `@app/<bc>/shared/cubes/` in the BC owning the fact table, registration via `forFeature` in that BC's `@api` module, `forRoot()` imported once by reporting, contribution discovery, and the consequence of NOT registering a cube (its reports are deleted at the next boot as orphans); Step 0 inventory commands search `backend/src/@app/*/shared/cubes/*.cube.ts`; the canonical example path points to `@app/iam/shared/cubes/accounts-by-role.cube.ts`. Verify: `rg -n "infrastructure/cubes" .claude/skills/catalyst-report-creator` returns nothing.
- [x] 10.20 Add `shared/cubes/` (report cubes, two-barrel rule, fact-table ownership) to the placement map of `backend/.claude/skills/catalyst-project-structure/SKILL.md`. Verify: the placement tree lists `@app/<bc>/shared/cubes/<name>.cube.ts`.
- [x] 10.21 Update `blueprint/reporting/CONTEXT.md` (single registry, per-BC contributions, cube location, orphan deletion at boot, no execution cache on shared rows). Verify by reading the diff.
- [x] 10.22 If any SKILL.md frontmatter changed in 10.19–10.20, run `.claude/skills/catalyst-update-skill-registry/SKILL.md` to regenerate `.claude/skills/REGISTRY.md` (and the CLAUDE.md skills-index footers if a references file was added). Verify: `git diff --stat .claude/skills/REGISTRY.md` shows the regeneration, or the task records "no frontmatter change".

## 11. Verification gates

- [x] 11.1 Type-check and lint the diff: `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json`, the frontend build type-check (`pnpm --filter aurora-front exec tsc --noEmit -p tsconfig.app.json`), `pnpm back:lint`, Prettier on touched workspaces, barrels lint. Verify: all exit 0 with no new errors.
- [x] 11.2 Run both scoped suites once more: backend `pnpm --filter aurora-back test -- src/@aurora/modules/report-engine/ src/@app/reporting/`, frontend `npx ng test --include='src/@aurora/modules/report-viewer/**/*.spec.ts' --watch=false` and `npx ng test --include='src/app/domains/admin/apps/reporting/**/*.spec.ts' --watch=false`. Verify: green.
- [x] 11.3 Boot smoke: `pnpm --filter aurora-back start:dev` boots (registration validates the migrated cube), then execute `Cuentas por rol` from `/reporting` and confirm rows render and the network payload is `{ reportId, … }`.
- [x] 11.4 SPEC CONFORMITY — in FRESH context, NOT the implementer, READ-ONLY verifier (Read/Grep/Glob + Bash for scoped tests only): walk every requirement and scenario of `specs/report-engine`, `specs/report-catalog` and `specs/report-viewer` and classify each as implemented / partial / missing with evidence (file:line + covering test). Checked boxes are not evidence. Any partial or missing item returns to implementation before 11.5.
- [x] 11.5 SECURITY REVIEW — `/security-review` over the change diff in FRESH context, NOT the implementer (execute authorization by id, visibility reuse, removal of client-supplied selection, raw SQL compilation of user filter values). Fix confirmed findings before 11.6.
- [x] 11.6 FINAL VERIFICATION — `judgment-day` in FRESH context (two blind judges → orchestrator verifies every severe finding against the code → fix → one scoped re-judge). Judges must check test quality: each new test would fail if its logic broke. `/code-review high` does not apply (no `packages/` diff).
- [x] 11.7 Tick every T-195 acceptance criterion with evidence before opening the PR to `main`.

## 12. After archive

- [x] 12.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the declared rule actions (derogate BR-REPORT-001/002, scaffold the eight new rules) and fill their bodies. Verify: `pnpm br:validate` passes.
- [x] 12.2 After archive, update the `## Purpose` of `openspec/specs/report-engine/spec.md` (it still describes a Sequelize builder and a `params` field). Verify: `rg -n "Sequelize|params" openspec/specs/report-engine/spec.md` returns nothing.
