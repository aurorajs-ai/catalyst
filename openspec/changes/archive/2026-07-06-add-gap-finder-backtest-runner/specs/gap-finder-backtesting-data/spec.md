# Spec: gap-finder-backtesting-data

El agregado `backtest-run` gana un bloque de estado del ciclo de vida que espeja el de `study-run` (design D8), para que la ejecución del run sea observable y gestionable por el runner walk-forward.

## MODIFIED Requirements

### Requirement: Backtest runs identify engine version and parameters

The system SHALL provide a `GapFinderBacktestRun` aggregate with engineVersion, universe, periodStart/periodEnd dates, rebalance (default QUARTERLY) and params json, so results are comparable across engine versions (FR-34), AND a lifecycle state block mirroring `study-run`: a `status` enum (`QUEUED`/`RUNNING`/`DONE`/`FAILED`, default `QUEUED`, indexed), a `currentStep` progress cursor of the walk-forward (varchar, nullable — a backtest has a `(quarter, company)` cursor rather than the fixed pipeline steps of `study-run`), an `error` free-text field (populated only on `FAILED`) and `startedAt`/`finishedAt` timestamps, so the runner can drive the run RUNNING→DONE/FAILED and the state is observable.

#### Scenario: Create a run for an engine version

- **WHEN** a backtest-run is created for engineVersion `1.1.0` and period 2016-2024
- **THEN** it persists with its parameters and is listable filtered by engineVersion

#### Scenario: Run lifecycle is observable

- **WHEN** the runner starts a backtest-run
- **THEN** the run transitions `QUEUED`→`RUNNING` with `startedAt` set and `currentStep` advancing across the walk-forward, and reaches `DONE` with `finishedAt` set on success or `FAILED` with `error` populated on an infrastructure failure

### Requirement: Backtest results persist walk-forward verdicts per quarter and company

The system SHALL provide a `GapFinderBacktestResult` aggregate with backtestRunId FK (inverse navigation from the run), asOf date, companyId FK, verdict enum (same five levels as study), compositeScore, forward returns at 6/12/24 months and sector/market 12-month references, with a composite unique index on (backtestRunId, asOf, companyId) and no bulk update/upsert operations (results are write-once per run as data convention; design D6).

#### Scenario: Uniqueness per run, date and company

- **WHEN** a second result is created for the same backtestRunId, asOf and companyId
- **THEN** the database rejects it by the composite unique index

#### Scenario: Results navigable from their run

- **WHEN** results exist for a backtest-run
- **THEN** the run detail resolves its backtestResults navigation for the monotonía/spread analysis of later phases
