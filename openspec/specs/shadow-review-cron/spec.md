# shadow-review-cron Specification

## Purpose
TBD - created by archiving change add-gap-finder-postmortem-review. Update Purpose after archive.
## Requirements

### Requirement: A weekly native cron computes shadow reviews for matured horizons

A backend-native scheduler SHALL run weekly (`@Cron('0 7 * * 1')`, UTC, named job, session advisory lock with an id distinct from every reserved lock, enabled unless `GAP_FINDER_SHADOW_REVIEW_ENABLED` is `'false'`), placed at `@app/gap-finder/shared/services/` as a thin `@Cron` wrapper delegating to a testable service, registered provider-only in the generated gap-finder module and reusing the `ScheduleModule` already imported (without `forRoot`) since V5. Per run it makes one profile call per distinct ticker (FMP budget) and, for each active decision and each horizon in {6, 12, 24} whose maturity window is currently open and has no existing row, persists one `decision-review` row through the generated `GapFinderCreateDecisionReview` handler.

#### Scenario: A just-matured horizon gets a review

- **WHEN** the cron runs and a decision's 6-month horizon matured 3 days ago and has no `decision-review` row for `horizonMonths = 6`
- **THEN** a `decision-review` row is created for `(decisionId, 6)` with a real `assetReturnPct` from `priceAtDecision` to the live price and `computedAt` set to the measurement instant

#### Scenario: Reusing the schedule module without forRoot

- **WHEN** the gap-finder module wires the shadow-review scheduler
- **THEN** it registers the scheduler and service as providers only and does NOT re-add `ScheduleModule.forRoot()` (already registered app-wide)

### Requirement: The maturity tolerance window governs when a horizon is computed

A horizon SHALL be computed only when today is at or after its maturity date (`decision.createdAt + horizonMonths`) and no later than that maturity date plus `SHADOW_REVIEW_TOLERANCE_DAYS` (14); a horizon not yet reached MUST NOT be computed, and a horizon whose window has already closed MUST NOT be backfilled with today's price (it stays sin-dato permanently). The live price at that measurement moment is treated as the horizon price, with the bounded drift recorded in `computedAt`.

#### Scenario: A not-yet-reached horizon is skipped

- **WHEN** a decision's 12-month horizon matures next month
- **THEN** the cron creates no `decision-review` row for `horizonMonths = 12` this run

#### Scenario: A long-missed horizon is never fabricated

- **WHEN** a decision's 6-month horizon matured 8 months ago and no row was ever written for it
- **THEN** the cron creates no row for `horizonMonths = 6` (today's price is not the 6-month price) and the horizon remains sin-dato

### Requirement: Shadow tracking covers every decision and never fabricates

The cron SHALL iterate every active decision regardless of `outcome` (DISCARD, WAIT, ENTER) and regardless of whether its position is open or closed, because every decision carries a non-null `priceAtDecision` (BR-GAPFINDER-001). Each written row MUST keep `sectorReturnPct`, `marketReturnPct`, `alphaVsSectorPct`, `alphaVsMarketPct` and `rangeReached` as `null` (no Total-Return source; a single-point sample cannot prove a range touch), and MUST NEVER touch a decision's `outcome`, a watchlist item, or a position. A source error on one ticker MUST cause an honest skip of that ticker (no rows written, a warning log) while the rest of the run continues.

#### Scenario: A discard is shadow-tracked

- **WHEN** a DISCARD decision's 12-month horizon matures inside the window
- **THEN** a `decision-review` row is created with a real `assetReturnPct` (the omission cost) and null benchmarks/alpha

#### Scenario: Benchmarks stay sin-dato

- **WHEN** any `decision-review` row is written by the cron
- **THEN** its `sectorReturnPct`, `marketReturnPct`, `alphaVsSectorPct`, `alphaVsMarketPct` and `rangeReached` are all `null`

#### Scenario: Source error skips one ticker honestly

- **WHEN** the profile provider throws for one ticker while other tickers resolve
- **THEN** no `decision-review` row is written for that ticker's decisions this run, a warning is logged, and the other tickers are still processed

### Requirement: Writes are idempotent by the natural key

The cron SHALL write at most one row per `(decisionId, horizonMonths)`: before creating a row it MUST verify none exists for that pair, so re-running the cron (or two runs falling inside the same tolerance window) never produces a duplicate or recomputes an existing review. Each row is a single independent write with no cross-row transaction, so one failed row does not roll back the others.

#### Scenario: Re-running does not duplicate a review

- **WHEN** the cron runs twice over a decision whose 6-month `decision-review` row already exists
- **THEN** the second run writes nothing for `(decisionId, 6)` and the original row is preserved
