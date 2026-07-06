# Spec: gap-finder-backtesting-data

Persistencia de backtesting del BC `gap-finder` (núcleo G9 del PRD, FR-31..34). Fase 1 crea el modelo de datos; el runner walk-forward y el motor con `asOfDate` llegan en la Fase 3b.

## ADDED Requirements

### Requirement: Backtest runs identify engine version and parameters
The system SHALL provide a `GapFinderBacktestRun` aggregate with engineVersion, universe, periodStart/periodEnd dates, rebalance (default QUARTERLY) and params json, so results are comparable across engine versions (FR-34).

#### Scenario: Create a run for an engine version
- **WHEN** a backtest-run is created for engineVersion `1.0.0` and period 2016-2024
- **THEN** it persists with its parameters and is listable filtered by engineVersion

### Requirement: Backtest results persist walk-forward verdicts per quarter and company
The system SHALL provide a `GapFinderBacktestResult` aggregate with backtestRunId FK (inverse navigation from the run), asOf date, companyId FK, verdict enum (same five levels as study), compositeScore, forward returns at 6/12/24 months and sector/market 12-month references, with a composite unique index on (backtestRunId, asOf, companyId) and no bulk update/upsert operations (results are write-once per run as data convention; design D6).

#### Scenario: Uniqueness per run, date and company
- **WHEN** a second result is created for the same backtestRunId, asOf and companyId
- **THEN** the database rejects it by the composite unique index

#### Scenario: Results navigable from their run
- **WHEN** results exist for a backtest-run
- **THEN** the run detail resolves its backtestResults navigation for the monotonía/spread analysis of later phases
