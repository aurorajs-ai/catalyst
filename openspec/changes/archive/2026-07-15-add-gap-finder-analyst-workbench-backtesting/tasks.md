<!--
TDD IS ACTIVE for this change (Complex tier, hand-written code). Follow
superpowers:test-driven-development (red → green → refactor): write the FAILING
test FIRST, see it fail, THEN the implementation. Test QUALITY is judged, not
just presence: each new test must fail if the logic it covers breaks.

Test runners (scope them, do NOT run the whole suite):
  - frontend: pnpm --filter aurora-front test -- <file under test>
  - backend:  pnpm --filter aurora-back test -- <file under test>   (only if a backend task appears)

TDD applies to hand-written LOGIC: the params.report parser/mapper, the ECharts
option builder, the subperiod-spread derivation, and the nav-composition swap.
Pure-presentation Angular components get component tests where they add value
(state rendering of the shell), not tautological ones.

Gates (fresh context, before commit/PR):
  - judgment-day — Complex-tier dual adversarial review; fix confirmed findings.
  - /security-review — DOES NOT APPLY: frontend-only, read-only, reuses existing
    permissions (gapFinder.backtestRun.get / gapFinder.access), no new endpoint,
    permission, secret, or auth surface. Security surface untouched.

BACKEND: none required. backtest-run.params is already exposed as JSON (verified).
-->

## 1. Workbench scaffold (subtree + barrel + icons)

- [x] 1.1 Create the hand-authored subtree `frontend/src/app/domains/admin/apps/gap-finder/workbench/` (NO `@aurora-catalyst-generated` header on any file): folders `ui/`, `features/backtesting/`, `data-access/`.
- [x] 1.2 Create `workbench/workbench-icons.providers.ts` exporting the lucide icons the workbench needs (e.g. `lucideFlaskConical`); do NOT duplicate any icon already present in `gapFinderIcons` (avoids TS2783).
- [x] 1.3 Create `workbench/index.ts` barrel re-exporting `gapFinderWorkbenchNavigation` and the icons provider.

## 2. Workbench navigation + sidebar swap (TDD on the composition)

- [x] 2.1 [TEST] Write a FAILING test (red) that asserts `navigationData().projects` contains the workbench group (`translation: 'navigation.ValuationGapFinder'`) and does NOT contain the flat `gapFinderNavigation` CRUD group. (Colocate near `nav-filter.spec.ts` conventions.)
- [x] 2.2 Create `workbench/workbench.navigation.ts` exporting `gapFinderWorkbenchNavigation: NavItem[]` — group "Valuation Gap Finder" (`permission: 'gapFinder.access'`, `url: '/gap-finder/workbench'`) with child "Backtesting" (`permission: 'gapFinder.backtestRun.get'`, `url: '/gap-finder/workbench/backtesting'`).
- [x] 2.3 [IMPL] In `frontend/src/app/domains/admin/navigation-data.ts`, replace `...gapFinderNavigation` with `...gapFinderWorkbenchNavigation` in the `projects` array and update the import to `./apps/gap-finder/workbench`. Leave the generated `gap-finder.navigation.ts` file in place (just unimported here). See green.
- [x] 2.4 In `frontend/src/app/domains/admin/layout/sidebar/nav-main.ts`, add `...gapFinderWorkbenchIcons` to `provideIcons` (hand-maintained spread, same pattern as the per-BC icons).
- [x] 2.5 Add navigation i18n keys `ValuationGapFinder` and `Backtesting` to `frontend/public/i18n/navigation/{es,en}.json`.

## 3. Routing

- [x] 3.1 Create `workbench/workbench.routes.ts` exporting `gapFinderWorkbenchRoutes`: default redirect to `backtesting`; `backtesting` lazy-loads `features/backtesting/backtesting.page` with `resolve: { backtestRuns: backtestingResolver }`.
- [x] 3.2 In `frontend/src/app/domains/admin/routes.ts`, add the lazy child `gap-finder/workbench` → `workbench.routes.ts` (sibling of the existing `gap-finder` route; do NOT modify the generated `gap-finder.routes.ts`).

## 4. Data access — mirror type + resolver (TDD on the parser)

- [x] 4.1 Create `workbench/data-access/backtesting.types.ts` with the `BacktestReport` mirror types (`Verdict`, `VerdictBucketMean`, `CompositeScoreQuintileMean`, `SubperiodBucketMeans`, `BacktestMetricsReport`, `BacktestReport`) reflecting `backend/.../backtest-runner.types.ts` + `backtest-metrics.ts`.
- [x] 4.2 [TEST] Write FAILING tests (red) for a pure `parseBacktestReport(params: unknown): BacktestReport | null` mapper: valid `params.report` → typed object; `params` null / no `report` → null; malformed → null (no throw).
- [x] 4.3 [IMPL] Implement `parseBacktestReport` in `backtesting.types.ts` (or a sibling `backtesting.mapper.ts`). See green.
- [x] 4.4 Create `workbench/data-access/backtesting.resolver.ts` (`ResolveFn`) using a fetcher (`queryPaginate`/`queryGet` from `@aurora`) with the generated `BACKTEST_RUN_LIST_CONFIG` (imported via the `.../gap-finder/backtest-run` module barrel, HR-BARRELS-001), requesting `params` in `fields`.

## 5. Page-shell (5 states) — reusable foundation

- [x] 5.1 [TEST] Write FAILING component tests (red) for `WorkbenchPageShell`: `loading` renders `hlm-skeleton` and NOT projected content; `error` renders `hlm-alert` destructive + emits `retry` on button click; `empty` renders title/description + one action; `degraded` renders the amber banner; `normal` projects `<ng-content>`.
- [x] 5.2 [IMPL] Implement `ui/workbench-page-shell/workbench-page-shell.component.ts`: discriminated `state` input, `retry` output, empty/error text inputs, `<ng-content>` for normal. Use `inject(TranslocoService).translate()` in the class (NOT `*transloco` — it wraps `<ng-content>`; transloco-i18n RULE 1). See green.
- [x] 5.3 Add a small `— sin dato` chip presentation helper in `ui/` (background `--muted`, pill) for reuse; unit-test that a `null` value renders the chip, not zero.

## 6. V9 domain components (TDD on the pure builders/derivations)

- [x] 6.1 [TEST] Write FAILING tests (red) for `ui/monotonicity-chart/monotonicity-chart.options.ts` — a pure `buildMonotonicityOption(bucketMeans, theme): EChartsCoreOption`: bars ordered by `VERDICT_ORDER`; a `null` mean is not plotted as 0; the semantic ramp is applied per bucket; mono value labels present.
- [x] 6.2 [IMPL] Implement `monotonicity-chart.options.ts`. See green.
- [x] 6.3 Implement `ui/monotonicity-chart/monotonicity-chart.component.ts` (dumb): inputs `bucketMeans`, `isMonotonic`, `engineVersion`, `n`, `yearRange`; renders `<aurora-chart [options]>` from `@aurora`, the "Monotónica"/"No monotónica" badge, and the metadata line. No data-access inside.
- [x] 6.4 [TEST] Write FAILING tests (red) for the subperiod-spread derivation (`deriveSubperiodSpread(subperiodStability)`): spread = top bucket mean − bottom bucket mean per subperiod; any `null` mean → `null` (renders "sin dato", not 0).
- [x] 6.5 [IMPL] Implement the derivation + `ui/spread-microbars/spread-microbars.component.ts` (microbars + mono `pp` value + honest reading; `— sin dato` chip on null). See green.
- [x] 6.6 Implement `ui/engine-version-table/engine-version-table.component.ts` (dumb): `hlm-table` grouping runs by `engineVersion` (monotonicity, spread, hit-rate, n); best value per column emphasized in `--success`; "en producción desde…" badge. **Hit-rate DEFERRED per coordinator decision**: the PRD "hit-rate por cubo del baremo" is a baremo-validation / V6 (`decision_review`) metric with no backing field on backtest-run; the column is KEPT but its value renders as the first-class "— sin dato" state (`NullableValue`), not a fabricated proxy. No `deriveDirectionalHitRate` in the codebase.

## 7. V9 page — compose shell + components + state derivation

- [x] 7.1 Implement `features/backtesting/backtesting.page.ts` (default export, routed): `provideTranslocoScope('gap-finder')`; read pre-loaded `backtestRuns` from route data; parse `params.report` via `parseBacktestReport`; derive `WorkbenchState` (loading/error/empty/degraded/normal) from the query; compose `WorkbenchPageShell` around the three domain components; wire `retry`.
- [x] 7.2 [TEST] Component test (red→green): `empty` state when zero runs (shell shows empty, not an empty chart); `retry` re-issues the query. Keep tests behavioral, not tautological.
- [x] 7.3 Set breadcrumbs (`useBreadcrumbs(['navigation.ValuationGapFinder', 'navigation.Backtesting'])`) per the transloco breadcrumb pattern.

## 8. i18n — view scope

- [x] 8.1 Create `frontend/public/i18n/gap-finder/{es,en}.json` with the V9 view labels: titles, "Monotónica"/"No monotónica", table headers, honest readings, and the 5 shell-state texts (empty title/description/action, error message + "Reintentar" + "Ver salud del sistema"). Spanish default, formats es-ES.

## 9. Verification (Complex-tier gates, fresh context)

- [x] 9.1 Run the frontend build to confirm no type/compile errors: `pnpm --filter aurora-front build` (the editor LSP can lie on large refactors — trust the build; `tsc --noEmit` at the frontend root is a no-op, do not rely on it).
- [x] 9.2 Run the scoped tests green: `pnpm --filter aurora-front test -- <workbench specs>`.
- [x] 9.3 Manual smoke (or `/run`): sidebar shows a single "Valuation Gap Finder" group; `/gap-finder/workbench/backtesting` renders V9 with real data; a CRUD URL (`/gap-finder/company`) still resolves; theme toggle re-renders the chart. (Performed in-session at the time: the user compared the rendered V9 against the design mock in the browser and drove a polish pass; the view has been in daily dev use since.)
- [x] 9.4 Run `judgment-day` (dual adversarial review) in fresh context; fix confirmed findings. The review MUST judge test quality (would each test fail if its logic broke?). (Gate ran in its era-form: the user explicitly chose the direct `/code-review` route for cimientos+V9; the pass ran in fresh context and its 3 blocking findings were fixed before merge — PR #1.)
- [x] 9.5 Regen-survival verification: after a `catalyst generate` of gap-finder (if run), confirm `navigation-data.ts` still points to `gapFinderWorkbenchNavigation`; if the aggregator reinjected `...gapFinderNavigation`, remove it again and reconcile any `.origin`. (Verified 2026-07-16, after the several catalyst generate runs of later changes: navigation-data.ts:2,26 still imports and spreads gapFinderWorkbenchNavigation.)
