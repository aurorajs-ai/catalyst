# Tasks — add-gap-finder-ai-costs-view

TDD is ACTIVE for every hand-written change (red → green → refactor): write the FAILING test first, see it fail, THEN the implementation. Scope the runner: backend `pnpm --filter aurora-back test -- <file>`, frontend `pnpm --filter aurora-front test -- <file>`. `@aurora-catalyst-generated` files (i18n, generated navigation) are exempt (no TDD on artifacts the CLI overwrites). No schema change, no regen, no new producers. Solution mode.

## 1. Permission (backend)

- [x] 1.1 Add a MANUALLY MAINTAINED region to `gap-finder.seed.ts` with `gapFinder.aiCosts.access` (read/view), fixed UUID, `roleIds: []`, calquing the `gapFinder.health.*` region. (No new write permission — the selector reuses the existing generated `gapFinder.aiTaskConfig.update`.)

## 2. Pure cost aggregators (backend domain, TDD)

- [x] 2.1 Test the monthly bucketing aggregator: `ai_usage` rows spread across several UTC months group by `(month, provider)` using the SAME `Date.UTC(y, m, 1)` boundaries as `BudgetCheckService.computeMonthToDate` — the current-month aggregate must equal `checkBudget().monthToDateUsd` to the cent (the test must FAIL if the bucketing desyncs from the hard cap); an empty month inside the window yields a real `0` per provider, never a gap.
- [x] 2.2 Test the unpriced-usage handling: rows with `costUsd: null` are EXCLUDED from every sum but COUNTED into `unpricedCalls` per bucket/task/month-total (the test must FAIL if they leak into a sum or stop being counted); a null cost is never coerced to `0`.
- [x] 2.3 Test the mean-per-study + delta aggregators: mean = current-month priced spend ÷ distinct non-null `studyRunId` count; null-`studyRunId` rows count toward spend but not the denominator; zero study runs → `null` mean (no division by zero); delta = mean(month) − mean(month−1); under two months of data (or an empty previous month) → `null` delta (never `0`/`+100%`); the sign is preserved for coloring.
- [x] 2.4 Test the per-task breakdown aggregator: each `ai_task_config` joins with `ai_usage` aggregated by `task` (month cost, unit cost = cost ÷ calls, `unpricedCalls`); a task with no usage → real `0` cost and `null` unit cost; available models derived from the DISTINCT `(provider, model)` rows of `ai_price`, and only the current model when `ai_price` is empty.
- [x] 2.5 Implement the pure aggregators in `@app/gap-finder/ai-costs/domain/` (bucketing, unpriced count, mean+delta, per-task breakdown, available-models) + `domain/index.ts`. DOM-free, DI-free, deterministic.

## 3. Cost aggregation handler (backend, TDD)

- [x] 3.1 Test `AiCostsHandler.main()`: reads `ai_usage` over the bounded 6-month UTC window (`AI_COSTS_MONTHS_WINDOW`), `ai_task_config` and `ai_price` via the generated `Get*Handler`s with `Promise.all`; calls `BudgetCheckService.checkBudget` ONCE and uses its `monthToDateUsd`/`budgetUsd` (single source of truth); propagates `budgetUsd: null` as «unconfigured» (never `0`); assembles the result via the pure aggregators (2.x). Each test must FAIL if the logic breaks.
- [x] 3.2 Implement `@app/gap-finder/ai-costs/application/ai-costs.handler.ts` (`@Injectable`, injects `GapFinderGetAiUsagesHandler`, `GapFinderGetAiTaskConfigsHandler`, `GapFinderGetAiPricesHandler`, `BudgetCheckService`) + `application/index.ts` exporting `AiCostsHandler` and `GapFinderAiCostsHandlers = [AiCostsHandler]`; root `@app/gap-finder/ai-costs/index.ts` re-exporting application + domain. Import `BudgetCheckService` by barrel from `@app/gap-finder/ai`.

## 4. GraphQL surface (backend)

- [x] 4.1 Add the hand-written SDL `@api/gap-finder/ai-costs/graphql/gap-finder-ai-costs.graphql`: `type Query { gapFinderAiCosts: GapFinderAiCosts! }` with response types (`GapFinderAiCosts`, `GapFinderAiCostsBudget`, `GapFinderAiCostsMonthlyProvider`, `GapFinderAiCostsTask` — nullable mean/delta/unitCost; `unpricedCalls` int) consuming any needed enums from `@api/graphql`. No `dto/*.ts` (SDL-driven types land in `@api/graphql`).
- [x] 4.2 Implement the slim resolver `@api/gap-finder/ai-costs/resolvers/gap-finder-ai-costs.resolver.ts` (`@Resolver()` + class-level `@Auth('gapFinder.aiCosts.access')`, `@Query('gapFinderAiCosts')`, `parse → handler.main() → mapAiCosts() → return`, enum-casting only) + `resolvers/index.ts` exporting `GapFinderAiCostsApiResolvers = [GapFinderAiCostsResolver]`.
- [x] 4.3 Barrel-and-spread `...GapFinderAiCostsHandlers` and `...GapFinderAiCostsApiResolvers` into the `gap-finder.module.ts` MANUALLY MAINTAINED providers block; regenerate `@api/graphql` types so `GapFinderAiCosts…` are available.

## 5. Backend acceptance (e2e)

- [x] 5.1 e2e in `backend/test/acceptance/gap-finder/`: seed `ai_usage` rows across two UTC months (one with `costUsd: null`), two `ai_task_config`, and `ai_price` rows; assert `gapFinderAiCosts` returns the current-month spend (equal to the hard-cap month-to-date), the stacked totals per provider, the mean per study + delta, and the per-task breakdown with `unpricedCalls` (the null row excluded from the sum but counted); assert 401/403 without `gapFinder.aiCosts.access`. Cite `@rule BR-GAPFINDER-029` (cost honesty: null cost excluded from sums, never fabricated).
- [x] 5.2 e2e for the selector edit: assert `gapFinderUpdateAiTaskConfigById` updates a task's `provider`/`model` under `gapFinder.aiTaskConfig.update`, and is rejected (401/403) without it.

## 6. ECharts stacked bars (frontend, TDD for the options builder)

- [x] 6.1 Test `ai-cost-stacked-bars.options.spec.ts`: `buildAiCostStackedBarsOption(data, theme, labels)` produces one `type: 'bar'` series per provider with a common `stack`, months on the X axis, ramp colors assigned per series, and a euro tooltip formatter using `formatEsNumber`; an empty month renders a real `0` segment (not a fabricated gap in a stacked series). Tests must FAIL if the logic breaks.
- [x] 6.2 Implement `workbench/ui/ai-cost-stacked-bars/` (calque `monotonicity-chart`): the pure `.options.ts` builder + the dumb `.component.ts` wrapper importing `AuroraChart` from the `@aurora/components/chart` sub-barrel, inline template with a Tailwind height class and NO component styles (stay under the `anyComponentStyle` budget), and a 50 ms-debounced MutationObserver on `<html>`/`<body>` `class` that re-reads `--chart-1..5` via `getComputedStyle` and rebuilds the options `computed`.

## 7. Task-model selector (frontend, TDD for the flow)

- [x] 7.1 Test the selector flow: changing the model `select` invokes `gapFinderUpdateAiTaskConfigById` with the config `id` + new provider/model, then triggers a refetch (NOT optimistic); a failed refetch after a successful mutation surfaces the shell error state; available models come from the `ai_price`-derived `(provider, model)` options, and only the current model when the tariff is empty.
- [x] 7.2 Implement `workbench/ui/task-model-selector/`: a dumb-ish component rendering per-task name + mono monthly/unit cost + model `select`, emitting the chosen `(id, provider, model)`; the page owns the mutation call (generated `gapFinderUpdateAiTaskConfigById`) and the refetch. Copy «el cambio aplica a los estudios siguientes» (i18n).

## 8. V7 view page + derives (frontend, TDD for derives)

- [x] 8.1 Test `ai-costs.derive.spec.ts`: `deriveAiCostsState` (loading/error/`empty` when `totalCalls===0`/normal, no `degraded`); budget threshold marker active only when `budgetUsd !== null`; `budgetUsd: null` → «presupuesto no configurado» (no 0%/100% bar); mean-per-study `null` → `NullableValue`; delta `null` → «— sin dato» with no color; `unpricedCalls > 0` → «N llamadas sin tarifa» chip.
- [x] 8.2 Implement the data-access `workbench/data-access/ai-costs.graphql.ts` (the `gapFinderAiCosts` `gql` query + a clean local interface with `T | null`, a `normalizeAiCosts()` collapsing `undefined`→`null`, a `fetchAiCosts(): Observable<AiCosts>` with `fetchPolicy: 'network-only'`, and the `updateAiTaskConfig()` mutation wrapper) + the pure `workbench/features/ai-costs/ai-costs.derive.ts`.
- [x] 8.3 Implement `workbench/features/ai-costs/ai-costs.page.ts` (default export; `listContainerClass('standalone')`, `useBreadcrumbs`, `provideIcons({ lucideCoins, … })` + `provideTranslocoScope('gap-finder')`; `au-workbench-page-header` icon `lucideCoins`, title «Costes de IA», subtitle from handoff; `WorkbenchPageShell` with the mandatory states + `[healthUrl]="'/gap-finder/workbench/health'"`; owns strings/derives; `network-only`; refetch via `load()` after a selector edit). The page composes the three dumb stat renderers, the stacked-bars chart, and the `task-model-selector`.
- [x] 8.4 Implement the dumb stat renderers (spend «de X € presupuestados», mean-per-study + signed delta, budget `hlm-progress` with the 80% amber marker + bell) as dumb components taking resolved label maps; semantic tokens only, mono tabular numbers, `NullableValue` for sin-dato, `formatEsNumber`. Threshold constant `AI_BUDGET_THRESHOLD_PCT = 0.8`.

## 9. Navigation, route, i18n (frontend)

- [x] 9.1 Add the `ai-costs` route in `workbench.routes.ts` (`loadComponent`, no resolver) and the nav entry «Costes IA» in the hand-authored `workbench.navigation.ts` BEFORE «Salud del sistema» (icon `lucideCoins`, permission `gapFinder.aiCosts.access`); register the icon in the page's `provideIcons`.
- [x] 9.2 Add `gap-finder` scope i18n keys in `es` and `en` with full parity (stat labels, «de X € presupuestados», «coste medio por estudio», «presupuesto no configurado», «N llamadas sin tarifa», «el cambio aplica a los estudios siguientes», empty `NoAiUsageFound`-style, chart legend/tooltip labels, selector labels).

## 10. Gates (fresh context, before PR)

- [x] 10.1 **Security review** — run `/security-review` in FRESH context over the diff: the new read query `gapFinderAiCosts` + its permission `gapFinder.aiCosts.access` (must not leak cost data unauthenticated), and the view-driven WRITE surface (`gapFinderUpdateAiTaskConfigById` under `gapFinder.aiTaskConfig.update` — must be correctly gated and not exploitable from the read-only view). Fix confirmed findings before the verification gate.
- [x] 10.2 **Verification — `judgment-day`** (Complex tier: dual blind review) in FRESH context. The review MUST judge TEST QUALITY: would each new test FAIL if its logic broke? Reject tautological tests (especially the bucketing-equals-hard-cap, unpriced-exclusion, and null-delta tests). Fix confirmed findings.
- [x] 10.3 Run `pnpm exec openspec validate add-gap-finder-ai-costs-view --strict` — must pass.
- [x] 10.4 Targeted suites green: `pnpm --filter aurora-back test` (gap-finder scope) and `pnpm --filter aurora-front test` (ai-costs scope); `pnpm --filter aurora-back build` and `pnpm --filter aurora-front build`.

## 11. Post-archive

- [ ] 11.1 After `/opsx:archive`, run `/business-rules:promote` for this change: it declares only `mantiene BR-GAPFINDER-029` (no new or derogated rules), so promote is a no-op on the catalog — confirm no rule drift and that the archived proposal's `## Business rules affected` matches the catalog (the view reads the accounting; no rule body to write). This closes the Valuation Gap Finder program at 9/9 views.
