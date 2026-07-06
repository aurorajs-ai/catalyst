# Spec: gap-finder-backtesting

El runner walk-forward, el scoring de retornos realizados y las métricas de monotonía/spread (Fase 3b-ii, design D1-D10). REUTILIZA el motor de producción vía `asOfDate` (ADR-013) — nunca una implementación paralela. Alcance v1a: universo actual (AAPL + ~9 peers), validate-only, con caveats de muestra fina + sesgo de supervivencia reportados en voz alta.

## ADDED Requirements

### Requirement: Walk-forward runner reuses the production engine via asOfDate

The runner SHALL execute the backtest by calling the production engine — `EngineInputAssembler.assemble({ ticker, asOfDate })` followed by `computeEngineResult(input)` — directly for each quarterly `asOf` date across the universe, and MUST NOT reimplement or fork the scoring logic (ADR-013); it invokes the same assembler and the same pure core the live study flow uses, so a backtest measures exactly the baremo running in production, and it bypasses `ComputeStudyHandler` deliberately (its 422-on-notRated and persistence belong to the HTTP transport, not to a batch runner).

#### Scenario: Each quarterly cut runs the same engine

- **WHEN** the runner processes a `backtest-run` whose period spans several quarters
- **THEN** for every `(asOf, company)` it assembles the engine input in `asOfDate` mode and runs `computeEngineResult`, producing the same `verdict` and `compositeScore` the production engine (version `1.1.0`) would emit for that counterfactual date

#### Scenario: Engine is consumed, never modified

- **WHEN** the runner change is implemented
- **THEN** no file under `engine/domain/` changes, `ENGINE_VERSION` stays `1.1.0`, and the engine golden datasets are not regenerated

### Requirement: Walk-forward compute is point-in-time with no look-ahead

The compute at each `asOf` SHALL use only information available on or before that date, and the realized return measured AFTER the cut MUST NOT be fed back into the compute; the verdict of a cut is decided from `filingDate ≤ asOf`, `estimateDate ≤ asOf` and `priceDate ≤ asOf` data alone, while `fwdReturn` is computed independently from later prices and never influences the verdict or `compositeScore`.

#### Scenario: Realized return never leaks into the verdict

- **WHEN** the runner computes a verdict for `(asOf, company)` and then measures its 12-month forward return
- **THEN** the forward return is derived only from prices dated after `asOf` and is stored alongside the verdict, but the verdict and `compositeScore` were computed before any post-`asOf` price was read

#### Scenario: Weekend or holiday asOf resolves to the prior business day

- **WHEN** an `asOf` date has no `historical_price` row that day
- **THEN** the snapshot resolves to the most recent row on or before that date (via `resolveHistoricalSnapshot`), never a later value

### Requirement: A NOT_RATED result is a skip, not a failure

The runner SHALL treat a `notRated: true` engine result for an `(asOf, company)` as a SKIP — no `backtest-result` row is written and the loop continues — and MUST NOT surface it as a run failure; a run whose cuts are mostly skips still finishes `DONE` with the rows it could compute, and only infrastructure errors abort a run to `FAILED`.

#### Scenario: Insufficient data at an early cut is skipped

- **WHEN** an early `asOf` yields `notRated` because too few peers have a resolvable historical price
- **THEN** no result row is written for that `(asOf, company)`, the runner continues, and the run does not fail

#### Scenario: Coverage is reported, not hidden

- **WHEN** a run completes with a mix of computed and skipped cuts
- **THEN** the run reaches `DONE` and the metrics report states the coverage (how many `(asOf, company)` cuts produced a result)

### Requirement: Each result row is written complete in a single create

The runner SHALL write each `backtest-result` row complete in one create — `verdict`, `compositeScore` and `fwdReturn6m`/`fwdReturn12m`/`fwdReturn24m` together — because for a historical period (2016-2024) all horizons are already in the past, so no later patch pass is needed; a horizon whose forward price is not covered by the backfill leaves that `fwdReturn` NULL, never fabricated.

#### Scenario: Verdict and realized returns persisted together

- **WHEN** the runner computes a cut whose 6/12/24-month horizons are all covered by the historical-price backfill
- **THEN** a single `backtest-result` row is created carrying the verdict, the compositeScore and all three forward returns, honoring the composite unique index `(backtestRunId, asOf, companyId)`

#### Scenario: Uncovered horizon stays null, not fabricated

- **WHEN** a cut's 24-month forward price is not present in the backfill window
- **THEN** `fwdReturn24m` is NULL for that row and no return is invented, while shorter covered horizons are populated

### Requirement: Realized return computed from point-in-time historical prices

The realized forward return SHALL be computed as `price(asOf+H) / price(asOf) − 1` for each horizon H (6/12/24 months), resolving both prices point-in-time from the `historical-price` aggregate (the row with `priceDate` on or before the target date, most recent), and MUST return NULL for a horizon when either price is unresolvable rather than fabricating a value.

#### Scenario: Forward return from two resolved prices

- **WHEN** both the `asOf` price and the `asOf+12m` price resolve from `historical-price`
- **THEN** `fwdReturn12m` equals `price(asOf+12m) / price(asOf) − 1`

#### Scenario: Missing endpoint price degrades to null

- **WHEN** the company has no historical price on or before `asOf+24m`
- **THEN** `fwdReturn24m` is NULL and no return is fabricated

### Requirement: Benchmark returns are deferred and left null in v1a

The runner SHALL leave `sectorReturn12m` and `marketReturn12m` NULL in v1a, and monotonicity/spread MUST be validated on RAW forward returns, because the §6b bar is explicitly NOT alpha and `historical-price` is keyed by `companyId` (an index/ETF is not a `GapFinderCompany`); modeling a benchmark-as-price-series-without-company belongs to the human-decision phase (FR-24/25 shadow tracking).

#### Scenario: Benchmark columns stay null

- **WHEN** the runner writes a `backtest-result` row in v1a
- **THEN** `sectorReturn12m` and `marketReturn12m` are NULL and the monotonicity analysis uses the raw `fwdReturn*` values only

### Requirement: Pure metrics calculator reports observed monotonicity honestly

The system SHALL provide a pure `computeBacktestMetrics(rows)` calculator in `engine/domain` that reports the OBSERVED ordering honestly, computing mean `fwdReturn` per verdict bucket (the five levels — the DoD's primary axis), `compositeScore` quintile means (continuous view), top-bottom spread and per-subperiod stability, and MUST NOT be built to force an ordering; if the five buckets do not order their mean forward returns, that is a valid finding the report presents as-is.

#### Scenario: Monotonicity computed by hand matches the calculator

- **WHEN** `computeBacktestMetrics` runs over a hand-built golden set with known per-bucket means
- **THEN** it returns the mean per verdict bucket, the score quintile means, the top-bottom spread and the per-subperiod stability exactly as hand-computed, with no dependency injection or side effects

#### Scenario: Disordered buckets are reported, not corrected

- **WHEN** the golden set's per-bucket means are NOT monotonic across the five levels
- **THEN** the calculator reports the non-monotonic ordering faithfully and applies no smoothing, reweighting or reordering that would manufacture monotonicity

### Requirement: Metrics are comparable only within one engineVersion

The metrics SHALL be computed within a single run whose `engineVersion` is recorded, and results MUST NOT be aggregated across runs of different `engineVersion` (FR-34); a change in the baremo's weights or thresholds alters scores in a non-comparable way, so the report is always scoped to one engine version.

#### Scenario: Report is scoped to the run's engine version

- **WHEN** the metrics report is produced for a run recorded under `engineVersion 1.1.0`
- **THEN** it aggregates only that run's rows and states the engine version, without mixing rows from a run under a different version

### Requirement: A thin authenticated REST endpoint kicks a run

The system SHALL expose a thin authenticated `POST` endpoint guarded by `@Auth('gapFinder.backtestRun.create')` that kicks a backtest run inline (the universe is tiny, ~320 computes), delegating the walk-forward loop, scoring and metrics to the runner service; the nightly cron wrapper (NFR-07) is a later phase and is NOT part of v1a.

#### Scenario: Authenticated request starts a run

- **WHEN** an authenticated caller with the `gapFinder.backtestRun.create` permission POSTs to the endpoint
- **THEN** a `backtest-run` is driven through its lifecycle inline and the run's metrics report is returned

#### Scenario: Unauthenticated or unpermitted request is rejected

- **WHEN** a request without a valid OAuth token or without the `gapFinder.backtestRun.create` permission hits the endpoint
- **THEN** the API rejects it with an authentication/authorization error and no run is started
