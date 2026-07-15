# ai-costs-view Specification

## Purpose
TBD - created by archiving change add-gap-finder-ai-costs-view. Update Purpose after archive.

## Requirements

### Requirement: The V7 workbench view renders the AI cost stats honestly

A workbench view at `/gap-finder/workbench/ai-costs` SHALL render, behind the `gapFinder.aiCosts.access`-gated navigation entry, a row of three S stats fed by `gapFinderAiCosts` — the current-month spend (large mono, «de X € presupuestados»), the mean cost per study with its month-over-month delta, and the budget with an `hlm-progress` bar — using `WorkbenchPageShell` with its mandatory states, semantic tokens only (no hardcoded colors), `NullableValue` for sin-dato, `formatEsNumber` for es-ES numbers, and es/en i18n parity. The mean-per-study delta MUST render «— sin dato» (no color) when the backend returns a `null` delta, and any `unpricedCalls > 0` MUST surface a «N llamadas sin tarifa» chip so the spend figure is never silently understated.

#### Scenario: A null delta renders sin-dato without a color

- **WHEN** `gapFinderAiCosts` returns a `null` month-over-month delta (under two months of data)
- **THEN** the mean-cost stat shows the mean and renders the delta as «— sin dato», not `0` and not a green/red signed number

#### Scenario: Unpriced usage is surfaced next to the spend

- **WHEN** the current month has priced usage plus some `costUsd: null` calls
- **THEN** the view shows the priced spend AND a «N llamadas sin tarifa» chip, never folding the unpriced calls into the spend

### Requirement: The budget bar shows a threshold marker and an honest unconfigured state

The budget stat SHALL render an `hlm-progress` bar with an amber threshold marker at `AI_BUDGET_THRESHOLD_PCT` (80%, a presentational constant) and a bell that lights only when `monthToDate / budget >= 0.8` AND the budget is configured. When the backend returns `budgetUsd: null` (neither the `gapFinder.ai.monthlyBudgetUsd` key-value nor the env is set — fail-open), the view MUST render an honest «presupuesto no configurado» state instead of a fabricated 0%/100% bar, and the threshold marker and bell MUST stay inactive. The budget is display-only in this view; editing it stays in the tools key-value admin.

#### Scenario: The bell lights past the threshold

- **WHEN** the month-to-date spend reaches 80% of a configured budget
- **THEN** the amber marker sits at 80% of the bar and the bell is lit

#### Scenario: An unconfigured budget is honest, not a fabricated ratio

- **WHEN** `gapFinderAiCosts` returns `budgetUsd: null`
- **THEN** the budget stat shows «presupuesto no configurado», the progress bar is not painted at 0% or 100%, and the threshold marker and bell are inactive

### Requirement: Monthly spend is rendered as a stacked bar chart per provider

The view SHALL render the monthly spend as an ECharts stacked bar chart (one series per provider, stacked, months on the X axis), calquing the `monotonicity-chart` precedent: a pure options builder, a dumb wrapper importing `AuroraChart` from the `@aurora/components/chart` sub-barrel (never the root barrel), no component styles (to stay under the `anyComponentStyle` budget), semantic `--chart-1..5` tokens resolved at runtime, a MutationObserver that re-reads the theme and rebuilds the options on theme change, and a tooltip formatting euros with `formatEsNumber`. An empty month inside the window MUST render as a real `0` segment, never a fabricated gap.

#### Scenario: One stacked series per provider over the month window

- **WHEN** the query returns spend for two providers across the 6-month window
- **THEN** the chart shows one stacked bar series per provider with the ramp colors, months on the X axis, and a euro tooltip

#### Scenario: The chart re-themes on a palette/dark-mode switch

- **WHEN** the user toggles dark mode or swaps the theme palette
- **THEN** the wrapper re-reads `--chart-1..5` and rebuilds the per-series colors (not only `AuroraChart`'s own keys)

### Requirement: The view has a legitimate empty state distinct from a permanent shell

The view SHALL derive its shell state as `loading` / `error` / `empty` / `normal` (no `degraded`), where `empty` is entered only when there are zero `ai_usage` calls — an honest «aún no hay consumo de IA registrado» with an explanation that data will appear once studies run with AI, NOT a permanent placeholder. Data MUST be fetched `network-only` (a cached cost state would mislead after a new study or a selector edit).

#### Scenario: Zero usage shows an honest empty, not a fabricated dashboard

- **WHEN** there are no `ai_usage` rows at all
- **THEN** the view renders the `empty` state explaining that AI consumption will appear once studies run, not zero-filled widgets

#### Scenario: A cost state is never served stale

- **WHEN** the view loads or reloads after a selector edit
- **THEN** it fetches `gapFinderAiCosts` `network-only`, never returning a cached cost total

### Requirement: The view is registered in navigation before the health entry

A navigation entry «Costes IA» SHALL be added to the hand-authored `workbench.navigation.ts` before the «Salud del sistema» entry (prototype order), gated by `gapFinder.aiCosts.access`, with the `lucideCoins` icon registered in the page's `provideIcons`, and a matching `ai-costs` route in `workbench.routes.ts` (a `loadComponent` with no resolver — the page fetches in its constructor). The page MUST wire `WorkbenchPageShell.healthUrl` to `/gap-finder/workbench/health` so its error state offers a jump to system health.

#### Scenario: The entry appears gated and ordered

- **WHEN** the workbench sidebar renders for a user holding `gapFinder.aiCosts.access`
- **THEN** «Costes IA» appears before «Salud del sistema» and routes to `/gap-finder/workbench/ai-costs`

#### Scenario: The entry is hidden without the permission

- **WHEN** the sidebar renders for a user lacking `gapFinder.aiCosts.access`
- **THEN** the «Costes IA» entry is not shown
