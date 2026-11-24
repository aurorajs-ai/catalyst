<!--
TDD IS ACTIVE for this change (Complex tier, hand-written framework code). Follow
superpowers:test-driven-development (red → green → refactor): write the FAILING
test first, see it fail, THEN the implementation.
Test runners (scope each to the file under test, NOT the whole suite):
  Backend:  pnpm --filter aurora-back test -- <spec-file>
  Frontend: pnpm --filter aurora-front test -- <spec-file>
TDD applies to all hand-written engine and viewer logic.
TDD does NOT apply to CLI-generated scaffolds (@aurora-catalyst-generated headers).
Gates (fresh context, before commit/PR):
  - /security-review — REQUIRED: raw SQL, tenant scoping, SOPS read-only role secret.
  - judgment-day    — Complex-tier dual review after security findings are fixed.
-->

<!-- ─── DELIVERY FORECAST ─────────────────────────────────────────────────── -->
<!--
Decision needed before apply: Yes
Chained PRs recommended: Yes
400-line budget risk: High

This change introduces ~1,500–2,500 estimated changed lines (engine model +
builder + scoping + two result modes + preflight + BC reporting YAML + handlers +
module wiring + frontend @aurora utilities + frontend catalog + master-detail UI).
Three chained PR slices are recommended, one per phase:

  PR-1: PHASE 1 — Backend engine (@aurora)
    Branch: feature/reporting-engine
    Target:  main
    Scope:   All tasks in Phase 1 (engine model, builder, scoping, result modes,
             read-only pool + preflight).
    Gate:    Unit tests green.

  PR-2: PHASE 2 — Frontend viewer (@aurora utilities + app UI)
    Branch: feature/reporting-viewer  (based on PR-1 merge)
    Target:  main (or PR-1 branch pre-merge)
    Scope:   All tasks in Phase 2 (buildReportColumns, fetch adapter, filter form,
             catalog master-detail, 6 states).
    Gate:    Unit tests green; depends on PR-1 contract.

  PR-3: PHASE 3 — Backend catalog BC + pilot report + gates
    Branch: feature/reporting-catalog  (based on PR-1 merge)
    Target:  main (or PR-1 branch pre-merge)
    Scope:   All tasks in Phase 3 (YAML schema, catalyst generate, handlers,
             favorites, catalog query, seed, pilot report wiring, security-review,
             judgment-day).
    Gate:    /security-review clean; judgment-day clean.

PR-2 and PR-3 may proceed in parallel after PR-1 merges.
-->

## Phase 1 — Backend Engine (`@aurora`)

> Delivers: `report-engine` capability.
> All tasks in this phase are sequential. No PR merge dependency on other phases.

### 1. CUBO/INSTANCIA model — token + registration (spec: Cube definition model, Cube registration by dependency inversion)

- [x] 1.1 [TEST] Write failing unit tests for `ReportCube` model validation:
  - Registration throws naming the missing table when `tenantColumns` is incomplete (spec scenario: "Cube registration fails when tenantColumns is incomplete").
  - Registration succeeds when all tables have entries (spec scenario: "Cube registration succeeds when all tables have tenant columns declared").
  - Test file: `backend/src/@aurora/report-engine/report-cube.validator.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- report-cube.validator.spec.ts`

- [x] 1.2 [IMPL] Create `backend/src/@aurora/report-engine/` directory and implement:
  - `report-cube.types.ts` — TypeScript interfaces for `ReportCube` (key, resultMode, dimensions, measures, joins with cardinalidad, tenantColumns map, time-grains), `CubeInstance` / `ReportSelection` (jsonb shape), `ColumnMeta`, `ResultMeta`, `ExecuteReportResult`, `TooLargeResult`.
  - `report-cube.validator.ts` — validates that every table referenced in the cube has a `tenantColumns` entry; throws at registration time otherwise.
  - `aurora-report.token.ts` — exports `AURORA_REPORT = Symbol('AURORA_REPORT')` and `provideReport(cube: ReportCube): Provider` (multi: true, useValue pattern identical to `AURORA_WIDGET`).
  - HR-PORTS-001 COMPLY: no import from `@app` in any of these files.

### 2. Selection whitelist validation (spec: Cube instance validated against whitelist)

- [x] 2.1 [TEST] Write failing unit tests for selection validation:
  - Selection with unknown dimension is rejected; error names the offending field (spec scenario: "Selection with unknown dimension is rejected").
  - Selection with unknown measure is rejected (spec scenario: "Selection with unknown measure is rejected").
  - Valid selection passes without error (spec scenario: "Selection with all fields in whitelist is accepted").
  - Test file: `backend/src/@aurora/report-engine/report-selection.validator.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- report-selection.validator.spec.ts`

- [x] 2.2 [IMPL] Create `report-selection.validator.ts` — validates a `ReportSelection` against the cube's whitelist (dimensions, measures, filters, sort fields); throws a typed validation error with the offending field name before any SQL is constructed.

### 3. Cardinality check — safe aggregation guard (spec: Cube definition model, D2 in design)

- [x] 3.1 [TEST] Write failing unit test for cardinality guard:
  - Engine rejects a measure that aggregates a "one" table through a "many" join (fanout risk; design D2: "motor rechaza medidas no seguras sobre joins multiplicadores").
  - Engine permits a measure on the fact table regardless of join cardinalidad declared.
  - Test file: `backend/src/@aurora/report-engine/report-cardinality.guard.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- report-cardinality.guard.spec.ts`

- [x] 3.2 [IMPL] Create `report-cardinality.guard.ts` — given a cube and a selection, checks each measure column against the join graph; rejects if aggregating a "one-side" column through a "many" join.

### 4. Sequelize GROUP BY builder (spec: executeReport contract, D6 in design)

- [x] 4.1 [TEST] Write failing unit tests for the SQL builder (use a mock Sequelize instance / `sequelize.query` spy):
  - Result always contains `columns`, `rows`, `meta` (spec scenario: "Result shape always contains columns, rows, and meta").
  - Columns list dimensions first, then measures (spec scenario: "Columns list dimensions first, then measures").
  - Test file: `backend/src/@aurora/report-engine/report-query.builder.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- report-query.builder.spec.ts`

- [x] 4.2 [IMPL] Create `report-query.builder.ts` — builds the GROUP BY SQL for a given cube and selection using Sequelize POJO + `sequelize.query` raw. Parametrized binds only (no string interpolation of user-supplied values). Returns `{ columns: ColumnMeta[], rows: unknown[][] }`. Does NOT apply tenant predicates or pagination (those are added in later tasks).

### 5. Tenant scoping — app-level predicates (spec: Tenant scoping always applied, D3 in design)

- [x] 5.1 [TEST] Write failing unit tests for tenant predicate injection:
  - Scalar tenant column generates `IN (:dTenants)` predicate (spec scenario: "Scalar tenant column generates IN predicate").
  - Array tenant column generates `&&` overlap predicate (spec scenario: "Array tenant column generates overlap predicate").
  - Both tables in a two-join cube receive their own predicate (spec scenario: "Tenant predicate applied to every joined table").
  - `IS NULL OR &&` branch when the column is declared nullable (design D3 gotcha).
  - Unauthenticated call throws before constructing any SQL (spec scenario: "Unauthenticated call is rejected before SQL execution").
  - Test file: `backend/src/@aurora/report-engine/report-tenant.scoper.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- report-tenant.scoper.spec.ts`

- [x] 5.2 [IMPL] Create `report-tenant.scoper.ts` — given the cube's `tenantColumns` map and `account.dTenants`, injects the correct predicate per table/join into the builder's WHERE clause. Supports both scalar (`IN`) and array (`&&` overlap + NULL branch). Throws `UnauthorizedException` if account is absent. @rule BR-REPORT (tenant-scoping-always, crystallized after archive).

### 6. Client result mode — hard row cap (spec: Client result mode with hard row cap, D5 in design)

- [x] 6.1 [TEST] Write failing unit tests for client mode:
  - Result under cap returns full row set and no `tooLarge` flag (spec scenario: "Result under cap returns rows normally").
  - Result over cap returns sentinel `{ tooLarge: true, columns: [], rows: [], meta: { total: null } }` with no partial rows (spec scenario: "Result over cap returns tooLarge sentinel").
  - Pagination params are ignored (spec scenario: "Pagination params are ignored in client mode").
  - Test file: `backend/src/@aurora/report-engine/result-modes/client-mode.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- client-mode.spec.ts`

- [x] 6.2 [IMPL] Implement `client-mode.ts` — executes a single SQL with `LIMIT cap + 1` to detect overflow; if result length > cap returns the `tooLarge` sentinel; otherwise returns the row set. Cap value is read from an injectable config (`REPORT_CLIENT_ROW_CAP`, default 50,000). Ignores pagination input. @rule BR-REPORT (cap-enforcement).

### 7. Server result mode — stable pagination, COUNT of groups, WHERE/HAVING routing (spec: Server result mode, D5 in design)

- [x] 7.1 [TEST] Write failing unit tests for server mode:
  - Returns paginated rows and `meta.total` = total group count (spec scenario: "Server mode returns paginated rows and total count").
  - Dimension filter generates `WHERE` predicate (spec scenario: "Dimension filter generates WHERE clause").
  - Measure filter generates `HAVING` predicate (spec scenario: "Measure filter generates HAVING clause").
  - ORDER BY includes a deterministic secondary sort column (spec scenario: "ORDER BY is stable with tie-breaking").
  - Hard row cap is NOT applied in server mode.
  - Test file: `backend/src/@aurora/report-engine/result-modes/server-mode.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- server-mode.spec.ts`

- [x] 7.2 [IMPL] Implement `server-mode.ts` — executes two queries: COUNT over the GROUP BY subquery (groups, not source rows), and paginated query with `LIMIT`/`OFFSET` + stable `ORDER BY` (primary sort from `SortingState` + deterministic tie-breaker). Routes `ColumnFilter` to `WHERE` (dimension) or `HAVING` (measure) via column type lookup.

### 8. `ReportRegistry` + `executeReport` composite entry point (spec: executeReport contract, Cube registration by dependency inversion)

- [x] 8.1 [TEST] Write failing unit test for the registry and top-level contract:
  - `executeReport('sales-by-region', ...)` resolves the cube from the `AURORA_REPORT` token (spec scenario: "Engine resolves registered cubes at runtime").
  - No import from `@app` in engine source (spec scenario: "Engine does not import @app cube modules directly") — enforce with a static import analysis assertion or file-system check in the spec.
  - Test file: `backend/src/@aurora/report-engine/report-registry.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- report-registry.spec.ts`

- [x] 8.2 [IMPL] Implement `report-registry.ts` (`@Injectable`, receives `@Inject(AURORA_REPORT) cubes: ReportCube[]`) and `execute-report.service.ts` — assembles the pipeline: resolve cube → validate cube (1.2) → validate selection (2.2) → check cardinality (3.2) → scope tenant (5.2) → dispatch to client-mode (6.2) or server-mode (7.2) per `cube.resultMode`.
  - Export public API from `backend/src/@aurora/report-engine/index.ts`.

### 9. Read-only DB pool + boot preflight (spec: Read-only DB connection and boot preflight, D4 in design)

- [x] 9.1 [TEST] Write failing unit tests for the preflight:
  - Successful preflight (role exists, write denied) allows boot (spec scenario: "Successful preflight allows boot").
  - Preflight failure (role absent OR write permitted) throws with a descriptive message and prevents start (spec scenario: "Preflight failure aborts boot").
  - `executeReport` uses the read-only pool, not the main pool (spec scenario: "Reports use the read-only pool, not the main pool").
  - Test file: `backend/src/@aurora/report-engine/report-db-pool.preflight.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- report-db-pool.preflight.spec.ts`

- [x] 9.2 [IMPL] Implement `report-db-pool.provider.ts` — creates a second Sequelize connection pool reading credentials from documented env variables (`REPORTS_DB_USER`, `REPORTS_DB_PASSWORD`, `REPORTS_DB_HOST`, `REPORTS_DB_NAME`); implement `report-preflight.service.ts` (`OnModuleInit`) that (a) verifies the read-only role can connect, (b) executes an `INSERT INTO`/`UPDATE` probe and asserts it is denied, throws with descriptive message if either check fails.
  - SOPS: document the new env vars in `blueprint/reporting/CONTEXT.md` (OPERATOR ACTION: add secrets to SOPS-encrypted env; requires age key).

- [x] 9.3 Create `backend/src/@aurora/report-engine/report-engine.module.ts` — NestJS module that exports `ReportRegistry`, `ExecuteReportService`, and `ReportPreflightService`; imports the read-only pool provider. This module is imported by the consumer BC (`reporting`) module.

---

## Phase 2 — Frontend Viewer (`@aurora` utilities + application UI)

> Delivers: `report-viewer` capability.
> Depends on Phase 1 contract (ColumnMeta, ExecuteReportResult shape) being stable before coding fetch adapter.
> Tasks 10–12 are the `@aurora` utilities (can start once Phase 1 types are published).
> Tasks 13–15 are the application-layer UI (depend on 10–12 completing).

### 10. `buildReportColumns` utility (spec: Generic viewer renders dynamic runtime columns, D8 in design)

- [x] 10.1 [TEST] Write failing unit tests for `buildReportColumns`:
  - Dimension columns have `meta.align = 'left'` (spec scenario: "Dimension columns are left-aligned").
  - Measure columns have `meta.align = 'right'`, es-ES locale formatting `1842 → '1.842'`, and unit suffix appended (spec scenario: "Measure columns are right-aligned with es-ES formatting").
  - Column array follows dimension-first order from `ColumnMeta[]`.
  - Test file: `frontend/src/@aurora/report-viewer/build-report-columns.spec.ts`
  - Runner: `pnpm --filter aurora-front test -- build-report-columns.spec.ts`

- [x] 10.2 [IMPL] Create `frontend/src/@aurora/report-viewer/build-report-columns.ts` — pure function mapping `ColumnMeta[]` → `ColumnDef[]` (TanStack); dimensions get left-aligned text cells, measures get right-aligned numeric cells with `Intl.NumberFormat('es-ES')` + unit + `tabular-nums`. Reuses existing `@aurora/components/data-table` `ColumnDef` type.

### 11. Server-mode fetch adapter (spec: Client mode uses static data table; server mode uses paginated fetch adapter, D8 in design)

- [x] 11.1 [TEST] Write failing unit tests for the fetch adapter:
  - Client mode does not re-fetch on page change (spec scenario: "Client mode does not re-fetch on page change").
  - Server mode calls `executeReport` with updated `pagination.page` on page change (spec scenario: "Server mode re-fetches on page change").
  - Server mode calls `executeReport` with updated `sort` on sort change, page resets to 1 (spec scenario: "Server mode re-fetches on sort change").
  - Test file: `frontend/src/@aurora/report-viewer/report-fetch-adapter.spec.ts`
  - Runner: `pnpm --filter aurora-front test -- report-fetch-adapter.spec.ts`

- [x] 11.2 [IMPL] Create `frontend/src/@aurora/report-viewer/report-fetch-adapter.ts` — Angular service / composable that wraps the `executeReport` Apollo/GraphQL call. For `server` mode: returns a paginate callback compatible with `usePaginatedDataTable`, translating `PaginationState`, `SortingState`, `ColumnFilter` → `executeReport` params. For `client` mode: single call, returns static rows.

### 12. Generic filter form from `FilterDescriptor[]` (spec: Generic filter form, D8 in design)

- [x] 12.1 [TEST] Write failing unit tests for filter-form derivation:
  - Filter bar renders one control per `FilterDescriptor` with correct type (spec scenario: "Filter bar renders one control per FilterDescriptor").
  - Applying filters calls `executeReport` in server mode / re-filters rows in client mode, page resets to 1 (spec scenario: "Applying filters triggers re-execution").
  - Test file: `frontend/src/@aurora/report-viewer/report-filter-form.spec.ts`
  - Runner: `pnpm --filter aurora-front test -- report-filter-form.spec.ts`

- [x] 12.2 [IMPL] Create `frontend/src/@aurora/report-viewer/report-filter-form.component.ts` — Angular component accepting `[filterDescriptors]: FilterDescriptor[]` and emitting `(filtersChange): AppliedFilters`; renders one widget per descriptor (date-range, select, text) using Spartan UI primitives. No hardcoded field names.

### 13. Generic report viewer component — 6 states (spec: Six viewer states, Client/server mode, Sortable sticky header, Column show/hide toggle, Export, D8 in design)

- [x] 13.1 [IMPL] Create `frontend/src/app/.../reporting/report-viewer/report-viewer.component.ts` (and template):
  - Accepts `[report]: ReportDefinition | null` input.
  - Derives state machine: no-selection → loading → populated | too-large | error | forbidden.
  - Reuses `@aurora/components/data-table` with composables (`usePaginatedDataTable` for server mode, `useStaticDataTable` for client mode). Column show/hide and Export reuse data-table's built-in column-toggle and export composables.
  - Sticky header (CSS `position: sticky; top: 0` on `thead`; `min-width`/`max-width` on col widths per design D8 gotcha, no `transition` on width).
  - Each state renders its designated UX (skeleton shimmer for loading, amber banner for too-large, red banner with Retry for error, lock icon for forbidden, centered prompt for no-selection).
  - Spartan/Tailwind design tokens only for neutral colors; category accent colors and favorites star color may be hardcoded constants (spec: "Spartan UI tokens — no hardcoded hex colors").
  - Uses `buildReportColumns` (task 10.2), fetch adapter (11.2), filter form component (12.2).
  - Column visibility MUST reset when a new report is selected (spec scenario: "Column visibility resets on report change").

### 14. Catalog master-detail layout (spec: Master-detail catalog layout, HoverCard, D8 in design)

- [x] 14.1 [IMPL] Create `frontend/src/app/.../reporting/report-catalog/report-catalog.component.ts` (and template):
  - Left panel fixed 376px, collapsible to 54px rail. Collapse uses `min-width`/`max-width` CSS (not `width` alone); NO `transition` on width (design D8 gotcha — blocks reflow and theme-variable transitions).
  - Favorites section at the top of the left panel (golden star color `#f5b301`); category groups below; buscador input filters by name/category.
  - Each card: name, category badge (with intentional accent color), `lastRowCount` badge, `lastRunAt` badge, star button toggling favorite.
  - `HlmHoverCardTrigger`/`HlmHoverCardContent` (Spartan HoverCard): openDelay ~320ms, closeDelay ~160ms; popover shows name, category badge, full description, metadata grid (frequency, lastRowCount, lastUpdated).
  - Right panel: `<app-report-viewer [report]="selectedReport" />` (task 13.1).
  - Clicking a card sets `selectedReport`; page and sort reset to initial values (spec scenario: "Clicking a report card opens it in the right panel without navigating away").
  - Forbidden state: left panel shows "No reports available / contact an administrator"; right panel shows lock-icon state.

### 15. Routing and module wiring for `reporting` frontend (spec: Master-detail layout)

- [x] 15.1 [IMPL] Add the `/reporting` route to the Angular router (lazy-loaded). Wire `ReportCatalogComponent` as the route component. Add the reporting entry to the navigation sidebar (if applicable to `nav-main` — check icon provider sync convention from project memory).
  - Export `buildReportColumns`, `ReportFetchAdapter`, `ReportFilterFormComponent` from `frontend/src/@aurora/report-viewer/index.ts`.

---

## Phase 3 — Catalog BC (`reporting`) + Pilot Report + Gates

> Delivers: `report-catalog` capability.
> Depends on Phase 1 (engine API contract and `executeReport` service).
> Can run in parallel with Phase 2 after Phase 1 merges.

### 16. Schema YAML + `CONTEXT.md` + `catalyst generate` (spec: Report aggregate, Per-account favorites)

- [x] 16.1 Create `blueprint/reporting/CONTEXT.md` — describes the `reporting` BC purpose, modules, aggregate `report`, aggregate `report-favorite` (pivot), business rules declared (BR-REPORT, BR-REPORT-FAVORITE), and documents the env variables / SOPS secrets for the read-only DB role (from task 9.2).
- [x] 16.2 Create `blueprint/reporting/reporting.aurora.yaml` — defines the `report` aggregate with fields from the spec (`definitionKey`, `name`, `description`, `category`, `owner`, `updateFrequency`, `selection` jsonb, `isSystem`, `accountId`, `visibility`, `tenantId`, audit fields, `lastRunAt`, `lastRowCount`) and the `report-favorite` pivot aggregate (`accountId`, `reportId`).
- [x] 16.3 Run `catalyst generate reporting` to scaffold the BC:
  - Generated output: `backend/src/@app/reporting/**`, `backend/src/@api/reporting/**`, `frontend/src/app/.../reporting/report/**`, `frontend/src/app/.../reporting/report-favorite/**`.
  - TDD does NOT apply to CLI-generated scaffolds; generated code is covered at the template level (Framework mode).
  - Verify the generated `reporting.module.ts` exists before task 17.

### 17. Hand-written handlers — catalog query, favorites lazy upsert, execution cache update (spec: Catalog listing, Per-account favorites, Report aggregate — lastRunAt/lastRowCount)

- [x] 17.1 [TEST] Write failing unit tests for catalog query handler:
  - Account without reporting-read permission receives empty list or 403 (spec scenario: "Account without reporting permission receives empty catalog").
  - Catalog is filtered by `account.dTenants` — reports outside the account's tenants are excluded (spec scenario: "Account only sees reports within their tenant scope").
  - Response includes a favorites group (spec scenario: "Catalog response includes favorites section").
  - Reports are grouped by category (spec scenario: "Catalog response groups reports by category").
  - Test file: `backend/src/@app/reporting/application/handlers/get-reporting-catalog.handler.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- get-reporting-catalog.handler.spec.ts`

- [x] 17.2 [TEST] Write failing unit tests for favorites toggle handler:
  - Toggle creates a favorite row on first call; `accountId` comes from `@CurrentAccount()`, not the payload (spec scenarios: "Toggle creates a favorite row on first call", "Client payload accountId is ignored"). @rule BR-REPORT-FAVORITE.
  - Toggle removes the row on second call (spec scenario: "Toggle removes favorite on second call").
  - Favorites are account-isolated (spec scenario: "Favorites are account-isolated").
  - Test file: `backend/src/@app/reporting/application/handlers/toggle-report-favorite.handler.spec.ts`
  - Runner: `pnpm --filter aurora-back test -- toggle-report-favorite.handler.spec.ts`

- [x] 17.3 [IMPL] Implement the following hand-written handlers in `backend/src/@app/reporting/application/handlers/`:
  - `get-reporting-catalog.handler.ts` — queries `report` filtered by permission + `tenantId IN account.dTenants` + visibility rules (`isSystem = true` OR `accountId = currentAccount.id`); enriches with favorites pivot; groups by category. Uses canonical `@api/graphql` types (HR-ACL-001 COMPLY — no double cast for `selection` jsonb; use runtime assertion or class-validator).
  - `toggle-report-favorite.handler.ts` — lazy upsert: if no row exists for `(currentAccount.id, reportId)` inserts; if exists, toggles. `accountId` resolved exclusively from `@CurrentAccount()` (HR-ACL-001 COMPLY, BR-REPORT-FAVORITE, BR-HUB-APP-ACCOUNT-001 pattern). @rule BR-REPORT-FAVORITE.
  - `update-report-execution-cache.handler.ts` — called after successful `executeReport`; updates `lastRunAt` and `lastRowCount` on the `report` row in a background fire-and-forget write. Does NOT block the response (spec: "These two fields MUST NOT block the response").

### 18. `executeReport` endpoint + module barrel-and-spread (spec: executeReport contract, D7 in design — HR-MODULES-001, HR-FLOWS-001)

- [x] 18.1 [IMPL] Implement the `executeReport` composite handler:
  - `backend/src/@app/reporting/application/handlers/execute-report.handler.ts` — receives `{ key, params, pagination?, sort?, filters? }`, resolves the account from `@CurrentAccount()`, calls `ExecuteReportService.executeReport(...)` from Phase 1, and on success dispatches `update-report-execution-cache` in the background.
  - DTO typed from `@api/graphql` canonical type (HR-ACL-001 COMPLY).
  - One composite handler, not one per transport. No duplicated dispatch (HR-FLOWS-001 COMPLY).
- [x] 18.2 [IMPL] Register via barrel-and-spread in the **generated** `backend/src/@api/reporting/reporting.module.ts` (edit the generated file; `.origin` reconciles regen):
  - `provideReport(...)` for the pilot cube (task 19).
  - `ExecuteReportHandler`, `GetReportingCatalogHandler`, `ToggleReportFavoriteHandler`, `UpdateReportExecutionCacheHandler`.
  - `ReportEngineModule` import (from Phase 1 task 9.3).
  - HR-MODULES-001 COMPLY: barrel-and-spread, no shadow module.

### 19. Pilot report cube — seeded system report exercising measure + 2 dimensions + 1 JOIN (spec: Seeded system reports, D7 in design)

> This task is the "proof of concept" — it validates the full Phase 1+3 pipeline end-to-end.

- [x] 19.1 [IMPL] Create the pilot cube definition in `backend/src/@app/reporting/infrastructure/cubes/pilot-report.cube.ts`:
  - Key: e.g., `'reporting.pilot'`.
  - 2 dimensions (e.g., category text + month text or equivalent available columns).
  - 1 measure (e.g., `COUNT(*)` or `SUM(amount)`).
  - 1 JOIN to a second table (exercises D1-bis cross-BC SQL relaxation).
  - `tenantColumns` declared for EVERY table referenced (validates D3 enforcement).
  - `resultMode: 'client'` (simpler gate for the pilot).
  - Register via `provideReport(pilotReportCube)` in task 18.2.
- [x] 19.2 [IMPL] Create seed `backend/src/@app/reporting/infrastructure/seeds/reporting.seed.ts` — idempotent upsert by `definitionKey` for the pilot system report (`isSystem = true`). Verify idempotency (spec scenario: "Seed is idempotent on re-deploy"). Wire seed to application bootstrap.
- [x] 19.3 Smoke-test the full pipeline locally (not a unit test): deploy a dev instance, confirm the pilot report appears in the catalog and `executeReport` returns correct rows scoped to the authenticated account's tenants. Confirm `lastRunAt`/`lastRowCount` update after execution. Document result in a PR checklist comment.

### 20. Security review gate — fresh context (raw SQL + tenant scoping + SOPS secret surface)

- [x] 20.1 Run `/security-review` in FRESH context over the full diff:
  - Focus areas: raw SQL parametrization (no string interpolation of `account.dTenants` or `selection` fields — D6), tenant scoping enforcement (D3), read-only role preflight fail-fast (D4), SOPS secrets documentation (task 9.2 / 16.1), `@CurrentAccount()` ACL on `executeReport` endpoint, `accountId` never accepted from client payload (BR-REPORT-FAVORITE / task 17.2).
  - Fix ALL confirmed findings before proceeding to task 21.
  - RESULT: engine core CLEAN per-area (SQL parametrization, tenant scoping, ACL, selection whitelist, client-mode cap). 3 findings fixed with TDD: (1) MEDIUM — read-only pool failed open when `REPORTS_DB_USER` unset → now boot-fails in production, dev fallback gated behind `NODE_ENV !== 'production'`; (2) LOW — favorite create/update handlers trusted client `accountId` → now overridden from `@CurrentAccount()` (guard fail-closed), plus `@CurrentAccount()` wired into the 6 favorite create/update transport files; (3) LOW — execution-cache find not tenant-scoped → now scoped by `definitionKey AND (tenantId IS NULL OR tenantId IN dTenants)`. 28 new tests green, backend build clean.

### 21. Complex-tier verification gate — `judgment-day` (fresh context, dual review)

- [x] 21.1 Run `judgment-day` (dual review, fresh context, blind) over the full diff:
  - Reviewer A: architecture + correctness (engine pipeline, port inversion, scoping, result modes, HR compliance).
  - Reviewer B: test quality — for each new test, ask "would this test FAIL if I broke the logic it covers?"; flag tautological tests.
  - Fix ALL confirmed findings (both reviewers) before committing the final PR merge.
  - RESULT: JUDGMENT APPROVED after 3 rounds. R1: fixed HIGH IDOR (favorite delete), MED (server-mode negative OFFSET / unbounded pageSize), 2 LOW-theoretical (nullable scalar tenant column; cardinality guard cross fan-out on 2+ many-joins). R2: strengthened a tautological bulk-delete test (didn't catch `Operator.and`→`Operator.or`) with exact-structure `toEqual`; tightened pageSize cap + scoper exception-type assertions; closed read-side IDOR (find-by-id, find-generic, get-list). R3 exhaustive sweep found a 9th unscoped handler (`paginate` favorites) — closed it. Favorite account-scoping IDOR class fully closed across all 9 handlers (create/create-bulk/update/delete-by-id/delete-bulk/find-by-id/find-generic/get-list/paginate); every handler resolves accountId from `@CurrentAccount()`, fails closed, and merges client `where` via `Operator.and` (narrows never widens). Engine core (SQL parametrization, tenant scoper, ACL, selection whitelist, client-mode cap) confirmed clean. Consolidated verification: `pnpm --filter aurora-back build` clean; reporting + report-engine suites 176 tests / 28 suites all pass. Systemic root cause (CLI generator emits favorite CRUD that trusts client accountId) logged as follow-up for `aurora-catalyst-cli`.

### 22. Business Rules catalog crystallization (post-archive)

- [x] 22.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the new rules declared in the proposal:
  - `BR-REPORT` in `reporting/report` — tenant-scoping-always invariant.
  - `BR-REPORT` in `reporting/report` — selection whitelist validation.
  - `BR-REPORT` in `reporting/report` — client mode hard cap enforcement.
  - `BR-REPORT-FAVORITE` in `reporting/report-favorite` — favorites belong exclusively to the account from JWT.
  - RESULT: promoted 4 rules (BR-REPORT-001 tenant-scoping, BR-REPORT-002 selection whitelist, BR-REPORT-003 client-mode row cap, BR-REPORT-FAVORITE-001 favorite ownership) into blueprint/reporting/business-rules/{report,report-favorite}.md, all `Estado: active` with real implementation/test citations; BR-HUB-APP-ACCOUNT-001 kept (referenced). `pnpm br:validate` → 0 errors. Aggregate .md files had to be created first (frontmatter) since the promote script does not create them; proposal `### Nuevas` lines were adjusted to the `- BR-<PREFIX> en ...` format the script parses.
  - Scaffolds are created in `blueprint/reporting/business-rules/report.md` and `blueprint/reporting/business-rules/report-favorite.md` with `state: proposed` and `[VERIFICAR]` markers; human fills the body and sets `state: active`.
