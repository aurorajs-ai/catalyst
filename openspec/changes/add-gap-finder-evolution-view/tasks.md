# Tasks — Gap Finder V4 · Evolución del ticker

TDD IS ACTIVE (tier Complex). Every pure-logic unit below follows red → green → refactor: write the FAILING `.spec.ts` first, see it fail, then the implementation. Test runner (scope it, do NOT run the whole suite):

```
pnpm --filter aurora-front test -- --testPathPattern 'gap-finder/workbench'
```

CLI-generated files (`@aurora-catalyst-generated` header) are exempt from TDD; every file below is hand-authored under `workbench/` (no header) or a pre-existing hand-authored file.

## 0. Scaffolding (no logic — no TDD)

- [ ] 0.1 Create `workbench/features/evolution/`, `workbench/features/evolution-selector/`, and the new `workbench/ui/price-evolution-chart/` + `workbench/ui/study-comparator/` folders.
- [ ] 0.2 Add the workbench-local price query file `workbench/data-access/evolution.graphql.ts` (string mirror of the generated pattern for `gapFinderPaginateHistoricalPrices` returning `pagination { total rows { id priceDate close } count }`) + the constants `EVOLUTION_PRICE_LIMIT` (≈2700), `STUDY_SERIES_LIMIT`, `DECISION_SERIES_LIMIT`, `PRICE_FIELDS`. (design.md TC1)

## 1. Pure logic — TESTS FIRST (TDD)

- [ ] 1.1 **Price-series fetch variables** — write `evolution.resolver.spec.ts` (or a `buildEvolutionQueryVariables.spec.ts`) asserting the built `QueryStatement` for prices has `where: { companyId: { eq } }`, `order: [{ field:'priceDate', dir:'asc' }]`, `limit: EVOLUTION_PRICE_LIMIT`, and selects `priceDate`/`close`; and that the decisions variables filter DIRECTLY by `companyId` with `relations: { study: true }` (design.md TC1/TC2). See it fail → implement the variable builders.
- [ ] 1.2 **Study/decision marker mapping** — write `evolution-markers.derive.spec.ts`: `mapStudyMarkers(studies)` projects each study to `{ date: studyDate, price, colorRole, label 'S1..Sn' }` in chronological order and colors by verdict (OVERVALUED→destructive, FAIRLY_VALUED→muted, UNDERVALUED→success); `mapDecisionMarkers(decisions)` projects each to `{ date: linked study.studyDate, price: priceAtDecision, label 'Entrada' }` and DROPS any without a plottable date/price (never fabricates a coordinate). See it fail → implement `evolution-markers.derive.ts`.
- [ ] 1.3 **Chart option builder** — write `price-evolution-chart.options.spec.ts`: `buildEvolutionOption(priceSeries, studyPoints, decisionPoints, theme, labels)` returns a `line` series with `sampling: 'lttb'`, two `scatter` series (circle studies with per-point `itemStyle.color` from `theme`, diamond decisions `--foreground`), `grid.right >= 44`, legend top-right, staggered scatter labels, NO earnings series, and passes a `null`/empty price series through as a gap (never a zero). See it fail → implement `price-evolution-chart.options.ts` (DOM/DI-free, theme+labels passed in — mirror `monotonicity-chart.options.ts`).
- [ ] 1.4 **Comparator delta math** — write `study-comparator.derive.spec.ts`: `deriveStudyComparison(a, b)` yields rows Veredicto/ValorBase/Rango/Precio/Sentimiento with a Δ (B − A) per numeric row; Δ sign classification (positive/negative/zero) is correct; a `null` on either side yields a no-data row/Δ (never `0`); Sentimiento is always "— sin dato". See it fail → implement `study-comparator.derive.ts`.
- [ ] 1.5 **Company selector columns/mapping** — write `evolution-selector.columns.spec.ts`: `getEvolutionSelectorColumns({ translator })` returns ticker + name columns (sortable/searchable), calqued from `report-selector.columns.ts`. See it fail → implement `evolution-selector.columns.ts`.

## 2. Components (dumb renderers — spec the rendering contract)

- [ ] 2.1 **PriceEvolutionChart component** (`price-evolution-chart.component.ts`, selector `au-price-evolution-chart`): consumes `AuroraChart` from `@aurora/components/chart` sub-barrel with `class="block h-80"`; reads semantic tokens (`--destructive`/`--success`/`--muted-foreground`/`--foreground`) via `getComputedStyle` + own debounced `MutationObserver` (pattern `monotonicity-chart.component.ts`), passes resolved theme into `buildEvolutionOption`; renders the honest earnings no-source note. Inputs: price series + study/decision markers + labels. (`afterNextRender` + `onDestroy` disconnect.)
- [ ] 2.2 **StudyComparator component** (`study-comparator.component.ts`, selector `au-study-comparator`): two `hlm-select`s of studies (default two most recent) + the comparison table with the signed Δ column via `NullableValue`/`formatEsNumber`; degraded state when `studies.length < 2`. Spec the select defaults + degraded branch.
- [ ] 2.3 **EvolutionSelectorActionsCell** (`evolution-selector-actions-cell.component.ts`): calqued from `report-selector-actions-cell.component.ts` — a "Ver evolución" dropdown item, input `onRequestOpen`.

## 3. Pages + data access

- [ ] 3.1 **`evolution.resolver.ts`** — `companiesSelectorResolver` (`queryPaginate` on `COMPANY_LIST_CONFIG`) and `evolutionResolver` (`forkJoin` of: company find-by-id, price series [local query], studies-by-company, decisions-by-company), returning `EvolutionResolvedData`. Reuse `STUDY_RELATIONS`/`getRelationsNode` from the study module barrel. (Fetchers, not composables.)
- [ ] 3.2 **`evolution-selector.page.ts`** — default-export standalone page, calqued 1:1 from `report-selector.page.ts` (`usePaginatedDataTable<GapFinderCompany>` on `COMPANY_LIST_CONFIG`, prepend actions column, `.seed(resolved)`, `au-data-table`/search/pagination), `onOpen(company)` → navigate `['/gap-finder/workbench/evolution', company.id]`. Wrapped in `WorkbenchPageShell`.
- [ ] 3.3 **`evolution.page.ts`** — default-export standalone page: `WorkbenchPageHeader` (icon `lucideChartLine`, title/subtitle from company) + `WorkbenchCard`(PriceEvolutionChart + earnings note) + `WorkbenchCard`(StudyComparator), all inside `WorkbenchPageShell` (5 states derived from the resolved data). `provideTranslocoScope('gap-finder')`, `provideIcons({ lucideChartLine })`.

## 4. Wiring (hand-authored files — mechanical)

- [ ] 4.1 **`workbench.routes.ts`**: add `evolution` (selector, `pathMatch: 'full'`, before `:companyId`) and `evolution/:companyId` routes with their resolvers.
- [ ] 4.2 **`workbench.navigation.ts`**: add the "Evolución del ticker" item (`lucideChartLine`, `permission: gapFinder.company.get`, `translation: navigation.Evolution`) after "Informe".
- [ ] 4.3 **`workbench-icons.providers.ts`**: register `lucideChartLine` in `gapFinderWorkbenchIcons` (guard against duplicate registration / TS2783).
- [ ] 4.4 **`report.page.ts` (V3)**: change the "Evolución" button from `disabled` to `(click)="goToEvolution()"`; add `goToEvolution()` → `router.navigate(['/gap-finder/workbench/evolution', study.companyId])`. Leave "Exportar" disabled (add a follow-up comment).
- [ ] 4.5 **`workbench/index.ts`**: export the new pages/components as needed (public surface via the existing barrel).

## 5. i18n

- [ ] 5.1 Add `gap-finder.evolution.*` keys to `frontend/public/i18n/gap-finder/{es,en}.json` (title, subtitle, chart legend/series labels, earnings no-source note, comparator headers/rows, degraded "nothing to compare", selector title/subtitle/empty + "Ver evolución", shell states). Reuse `gap-finder.report.Evolution` for the V3 button.
- [ ] 5.2 Add `navigation.Evolution` to the eager `navigation/{es,en}` scope.

## 6. Verification gate (fresh context, before commit/PR)

- [ ] 6.1 Run the scoped test suite green (`pnpm --filter aurora-front test -- --testPathPattern 'gap-finder/workbench'`); confirm each new test FAILS if its logic is broken (no tautological tests).
- [ ] 6.2 `pnpm --filter aurora-front build` (LSP editor errors are not authoritative — memory `lsp_stale_false_positives`).
- [ ] 6.3 `judgment-day` (dual review, tier Complex) in fresh context; fix confirmed findings. Review MUST judge test quality (would each test fail if the logic broke?).
- [ ] 6.4 Security gate: N/A (frontend read-only, existing permissions) — confirmed in proposal.md; do NOT run `/security-review` unless the diff grows a security surface.
- [ ] 6.5 Smoke: `pnpm dev:wt`, open `/gap-finder/workbench/evolution`, pick a company, verify the price line + study circles + decision diamonds render, the comparator defaults to the two newest studies with a signed Δ, and the V3 "Evolución" button navigates correctly.
