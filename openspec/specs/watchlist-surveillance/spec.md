# watchlist-surveillance Specification

## Purpose
TBD - created by archiving change add-gap-finder-decisions-watchlist. Update Purpose after archive.
## Requirements

### Requirement: Shared pure evaluators are the single source of surveillance truth

Surveillance evaluation logic SHALL live in pure functions under the judgment flow's domain (kill-criteria evaluator, price-range evaluator, latent P/L, earnings window) consumed by BOTH the `gapFinderSurveillanceSnapshot` query and the daily cron, so the view and the scheduler can never disagree. Only kill-criteria entries with `auto: true` and complete `{metric, threshold, direction}` are evaluated: `metric = price` resolves against the live quote, any other metric resolves against the LATEST `study` of the decision's company (read-only — BR-GAPFINDER-004). An entry with `auto: false` is MANUAL (neutral, never evaluated); a metric that cannot be resolved yields UNMEASURABLE — an evaluation MUST never be fabricated.

#### Scenario: Auto criterion triggers against the latest study

- **WHEN** a decision has killCriteria `[{criterion, metric: "netDebtEbitda", threshold: 4, direction: "above", auto: true}]` and the company's latest study reports netDebtEbitda 4.5
- **THEN** the evaluator reports that entry as TRIGGERED

#### Scenario: Manual criterion is never evaluated

- **WHEN** a killCriteria entry has `auto: false`
- **THEN** its status is MANUAL regardless of study or price data

#### Scenario: Unresolvable metric degrades honestly

- **WHEN** an auto entry names a metric absent from the latest study
- **THEN** its status is UNMEASURABLE and it never counts as a trigger

### Requirement: Live snapshot query evaluates on view load

The backend SHALL expose a GraphQL query `gapFinderSurveillanceSnapshot` (protected with `@Auth('gapFinder.judgment.access')`) returning active watchlist entries (WAITING | ALERTED, with decision and company) and OPEN positions (with decision, company and ENTRY event), each enriched with the live quote (`ProfileProvider.getProfile().price` — one call per distinct ticker), range evaluation (`inRange`, distance; null when the WAIT is TIMING-kind or the quote is missing), evaluated kill-criteria statuses, earnings-near flag, and latent P/L for positions. A source error on one ticker MUST degrade only that row (null quote, null/UNMEASURABLE evaluations, `degraded` flag) without failing the query.

#### Scenario: One ticker down degrades one row

- **WHEN** the snapshot is requested and the profile provider fails for one of three distinct tickers
- **THEN** the response contains all rows, with only the failing ticker's rows flagged degraded and their evaluations null, and the other tickers fully evaluated

#### Scenario: Latent P/L computed for open positions

- **WHEN** an open position entered at 40.00 × 100 has a live quote of 44.00
- **THEN** its snapshot row reports latentPnl 400.00 and latentPnlPct 10.0000

### Requirement: A daily native cron persists alerts

A backend-native scheduler SHALL run daily (`@Cron('0 6 * * *')`, UTC, named job, session advisory lock, enabled unless `GAP_FINDER_SURVEILLANCE_ENABLED` is 'false'), placed at `@app/gap-finder/shared/services/` as a thin `@Cron` wrapper delegating to a testable service, registered provider-only in the generated gap-finder module, importing `ScheduleModule` WITHOUT `forRoot` (already registered app-wide in OAuthModule). Per run it makes one profile call per distinct active ticker (FMP budget) and persists, through the generated update handlers: `watchlist_item.status` WAITING → ALERTED when a trigger fires (price inside the decision's interest range, a measurable kill-criterion triggered, or `nextEarnings` within 7 days), and `triggeredAt` stamped on the fired killCriteria entry only when previously absent (idempotent read-modify-write of the whole jsonb array).

#### Scenario: In-range price alerts a waiting item

- **WHEN** the cron runs and a WAITING item's decision has interest range 60–70 and the live quote is 65
- **THEN** the item ends ALERTED

#### Scenario: Re-running does not re-stamp

- **WHEN** the cron runs twice over a killCriteria entry whose triggeredAt is already set
- **THEN** the original triggeredAt timestamp is preserved

### Requirement: Surveillance never auto-executes and never marks on missing data

An alert SHALL only reopen the decision for human judgment: the cron never changes a decision outcome, never creates or closes positions, and never transitions any watchlist state other than WAITING → ALERTED (ALERTED never reverts automatically; CONVERTED and ARCHIVED are set only by human-initiated flows). A source error while fetching a ticker MUST cause an honest skip of that ticker — no ALERTED transition, no triggeredAt stamp, a warning log — while the rest of the run continues.

#### Scenario: Source error skips honestly

- **WHEN** the profile provider throws for a ticker during a cron run
- **THEN** no watchlist item or decision of that company is modified in that run, and other tickers are still processed

#### Scenario: Alert does not act on the position

- **WHEN** a kill criterion of an OPEN position's decision triggers
- **THEN** the decision's killCriteria entry is stamped but the position remains OPEN and untouched
