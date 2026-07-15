# backtesting-view Specification

## Purpose
TBD - created by archiving change add-gap-finder-analyst-workbench-backtesting. Update Purpose after archive.

## Requirements

### Requirement: Backtesting view reads params.report from GraphQL as-is

The backtesting view SHALL read the persisted backtest report from `backtest-run.params.report`, which is already exposed over GraphQL as the `JSON` scalar, WITHOUT any backend change. The view MUST parse the opaque `params.report` payload through a TypeScript mirror type (`BacktestReport`) that reflects the backend `backtest-runner.types.ts` / `backtest-metrics.ts` shapes, and MUST NOT hardcode field access without that type.

#### Scenario: Report parsed through the mirror type

- **WHEN** the view receives a backtest-run whose `params.report` is a populated object
- **THEN** it types the payload as `BacktestReport` (with `engineVersion`, `coverage`, and `horizons.{fwdReturn6M,fwdReturn12M,fwdReturn24M}` each a `BacktestMetricsReport`) and reads bucket means, monotonicity, quintile means, top-bottom spread, and subperiod stability from it

#### Scenario: Reads are gated by the existing permission

- **WHEN** the view or its resolver queries backtest-runs
- **THEN** access is gated by the existing `gapFinder.backtestRun.get` permission (the resolver's `@Auth`), and no new permission is introduced

### Requirement: Data access goes through fetcher in resolver

The backtesting view SHALL pre-load its backtest-runs via a fetcher (`queryPaginate` / `queryGet` from `@aurora`) inside a route `ResolveFn`, using the generated `BACKTEST_RUN_LIST_CONFIG` and requesting `params` in the field selection. Component-scoped stateful reads, if any, use a `useGraphql*` composable; the resolver MUST NOT use composables.

#### Scenario: Resolver pre-loads runs with params in the selection

- **WHEN** the `/gap-finder/workbench/backtesting` route activates
- **THEN** the resolver fetches backtest-runs including the `params` field and exposes them under `route.snapshot.data['backtestRuns']`

### Requirement: Monotonicity chart shows verdict-bucket bars with semantic ramp

The monotonicity chart SHALL render, for a chosen horizon (default 12M), one bar per verdict bucket ordered by `VERDICT_ORDER`, colored with the semantic ramp `--destructive → --muted → --success` (NOT the non-semantic `--chart-*` palette), rendered through `<aurora-chart>` from `@aurora`. It MUST print each bar value as a monospaced number on top, a "Monotónica" (success) / "No monotónica" (destructive) badge driven by `isMonotonic`, and a metadata line `engine <engineVersion> · n=<Σ n> · <year-range>`.

#### Scenario: Non-monotonic run shows the red badge

- **WHEN** the selected horizon's `isMonotonic` is `false`
- **THEN** the chart shows a destructive "No monotónica" badge next to the title

#### Scenario: Chart re-renders on theme change

- **WHEN** the app theme (palette or dark-mode) changes while the view is open
- **THEN** the chart re-reads the computed CSS tokens and re-renders (behavior provided by `@aurora/components/chart`; the view does not reimplement it)

#### Scenario: Chart option builder is a pure, testable function

- **WHEN** building the ECharts option from `bucketMeans`
- **THEN** the mapping is a pure function in `monotonicity-chart.options.ts` that can be unit-tested without a DOM, and the semantic ramp resolves from host tokens rather than hardcoded hex

### Requirement: Spread Q5−Q1 microbars per subperiod

The view SHALL render the Spread Q5−Q1 per subperiod as microbars with a monospaced `pp` value, deriving each subperiod spread from `subperiodStability[].bucketMeans` (top verdict bucket mean minus bottom verdict bucket mean). When a mean is `null` (no data), the value MUST render as a `— sin dato` chip, never as zero.

#### Scenario: Missing subperiod mean shows "sin dato"

- **WHEN** a subperiod's top or bottom bucket `mean` is `null`
- **THEN** that spread renders as a `— sin dato` chip instead of a computed zero

### Requirement: Engine-version comparison table

The view SHALL list backtest-runs grouped by `engineVersion` in an `hlm-table` comparing monotonicity, spread, hit-rate, and n. The best value per column MUST be emphasized in `--success`, and a badge indicates the version in production.

#### Scenario: Best value per column emphasized

- **WHEN** two or more engine versions are compared
- **THEN** the best value in each compared column is rendered emphasized in `--success`

### Requirement: Backtesting view uses the page-shell five states

The backtesting page SHALL compose `WorkbenchPageShell` and derive its state from the data query: `loading` while the resolver/composable is pending, `error` on failure (with working retry), `empty` when there are no backtest-runs, `degraded` when report coverage is partial, `normal` otherwise.

#### Scenario: No runs renders the empty state

- **WHEN** the query returns zero backtest-runs
- **THEN** the page renders the shell's `empty` state with a title, description, and a single action, not an empty chart

#### Scenario: Retry re-issues the query

- **WHEN** the page is in `error` state and the user clicks "Reintentar"
- **THEN** the `retry` output re-triggers the backtest-run query and the page leaves the error state on success
