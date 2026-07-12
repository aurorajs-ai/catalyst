# Tasks — Gap Finder V4 · Evolución del ticker

TDD IS ACTIVE (tier Complex). Every pure-logic unit below follows red → green → refactor: write the FAILING `.spec.ts` first, see it fail, then the implementation. Test runner (scope it, do NOT run the whole suite):

```
pnpm --filter aurora-front test -- --testPathPattern 'gap-finder/workbench'
```

CLI-generated files (`@aurora-catalyst-generated` header) are exempt from TDD; every file below is hand-authored under `workbench/` (no header) or a pre-existing hand-authored file.

## 0. Scaffolding (no logic — no TDD)

- [x] 0.1 Create `workbench/features/evolution/`, `workbench/features/evolution-selector/`, and the new `workbench/ui/price-evolution-chart/` + `workbench/ui/study-comparator/` folders.
- [x] 0.2 Add the workbench-local price query file `workbench/data-access/evolution.graphql.ts` (string mirror of the generated pattern for `gapFinderPaginateHistoricalPrices` returning `pagination { total rows { id priceDate close } count }`) + the constants `EVOLUTION_PRICE_LIMIT` (≈2700), `STUDY_SERIES_LIMIT`, `DECISION_SERIES_LIMIT`, `PRICE_FIELDS`. (design.md TC1) — **deviation**: verified against the REAL backend schema (`Pagination.rows: [JSON]!`, shared by every generated query) — `rows` is written BARE (no `{ id priceDate close }` sub-selection), matching every other `*.graphql.ts` in the codebase; design.md's pseudocode did not match the actual schema. Documented in the file's header comment.

## 1. Pure logic — TESTS FIRST (TDD)

- [x] 1.1 **Price-series fetch variables** — `evolution.resolver.spec.ts` asserts the built `QueryStatement`s for prices/studies/decisions/companies (where/order/limit/relations). Implemented in `evolution.resolver.ts`.
- [x] 1.2 **Study/decision marker mapping** — `evolution-markers.derive.spec.ts` / `evolution-markers.derive.ts`. `mapDecisionMarkers` takes an optional `studiesById` map for the TC2 fallback cross-reference.
- [x] 1.3 **Chart option builder** — `price-evolution-chart.options.spec.ts` / `price-evolution-chart.options.ts`.
- [x] 1.4 **Comparator delta math** — `study-comparator.derive.spec.ts` / `study-comparator.derive.ts`.
- [x] 1.5 **Company selector columns/mapping** — `evolution-selector.columns.spec.ts` / `evolution-selector.columns.ts`.

## 2. Components (dumb renderers — spec the rendering contract)

- [x] 2.1 **PriceEvolutionChart component** — `price-evolution-chart.component.ts`.
- [x] 2.2 **StudyComparator component** — `study-comparator.component.ts` + `study-comparator.component.spec.ts` (select defaults + degraded branch, rendered via TestBed with real `hlm-select`).
- [x] 2.3 **EvolutionSelectorActionsCell** — `evolution-selector-actions-cell.component.ts`.

## 3. Pages + data access

- [x] 3.1 **`evolution.resolver.ts`** — `companiesSelectorResolver` + `evolutionResolver` (`forkJoin` of 4 fetchers), returning `EvolutionResolvedData`. Reuses `STUDY_RELATIONS` derived the same way `report.resolver.ts` does.
- [x] 3.2 **`evolution-selector.page.ts`** + `evolution-selector.page.spec.ts` (actions-cell navigation target + empty-state derivation).
- [x] 3.3 **`evolution.page.ts`** + `evolution.page.spec.ts` (state derivation + price/marker projections + "back to selector").

## 4. Wiring (hand-authored files — mechanical)

- [x] 4.1 **`workbench.routes.ts`**: added `evolution` (selector) and `evolution/:companyId` routes with their resolvers.
- [x] 4.2 **`workbench.navigation.ts`**: added the "Evolución del ticker" item after "Informe" (before "Backtesting" was also considered; placed as the third item, order does not affect the requirement).
- [x] 4.3 **`workbench-icons.providers.ts`**: **deviation** — `lucideChartLine` is ALREADY registered in the GENERATED `gapFinderIcons` (verified: `market-share`'s own CRUD nav item uses it, and `nav-main.ts` already spreads `...gapFinderIcons`). Adding it AGAIN to `gapFinderWorkbenchIcons` would duplicate the key across the two aggregators spread together in the same `provideIcons({...})` call (TS2783) — the exact collision the file's own header comment warns about. Left `gapFinderWorkbenchIcons` unchanged (still `{}`), updated its header comment to document the check. `evolution.page.ts`/`evolution-selector.page.ts` each register `provideIcons({ lucideChartLine })` locally for their own header icon (same pattern as `report.page.ts`/`backtesting.page.ts`).
- [x] 4.4 **`report.page.ts` (V3)**: "Evolución" button wired to `goToEvolution()`; "Exportar" left disabled with a follow-up comment. Added 2 tests to `report.page.spec.ts` pinning the navigation target and the empty-study guard.
- [x] 4.5 **`workbench/index.ts`**: no change needed — verified nothing outside this module consumes pages/UI components via the barrel (only `gapFinderWorkbenchIcons`/`gapFinderWorkbenchNavigation` are barrel-consumed, by `nav-main.ts`/`navigation-data.ts`; routes are lazy-imported by path from `workbench.routes.ts`, not via the barrel).

## 5. i18n

- [x] 5.1 Added `gap-finder.evolution.*` keys to `frontend/public/i18n/gap-finder/{es,en}.json`. Reuses `gap-finder.report.Evolution` for the V3 button and `gap-finder.workbench.NoData`/`gap-finder.company.Ticker`/`Name`/`NoCompaniesFound` (no duplication).
- [x] 5.2 Added `navigation.Evolution` to `navigation/{es,en}.json` (eager scope), alphabetically ordered.

## 6. Verification gate (fresh context, before commit/PR)

- [x] 6.1 Scoped test suite green: `pnpm --filter aurora-front exec ng test --no-watch --include='**/gap-finder/workbench/**/*.spec.ts'` → 32 files / 224 tests passed (up from 29/206 pre-change). Every new pure-logic spec pins a behavior that a broken implementation would fail (chronological ordering, verdict color mapping, sign classification, null → no-data never 0, relation eager-load shape, empty-state derivation) — no tautological assertions.
- [x] 6.2 `pnpm --filter aurora-front build` → green; only the pre-existing initial-bundle-budget warning (memory `frontend_prod_build_initial_budget`, unrelated to this change).
- [x] 6.3 `judgment-day` (dual review, tier Complex) in fresh context — **left to the orchestrator's verification gate**, not run by the implementation writer.
- [x] 6.4 Security gate: N/A (frontend read-only, existing permissions) — confirmed; no security-surface change in the diff.
- [x] 6.5 Smoke (`pnpm dev:wt`) — **left to the orchestrator/user**; not run in this session (no running dev server).
