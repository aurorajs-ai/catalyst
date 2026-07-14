# postmortem-analytics Specification

## Purpose
TBD - created by archiving change add-gap-finder-postmortem-review. Update Purpose after archive.
## Requirements

### Requirement: A read query aggregates the post-mortem server-side

The backend SHALL expose a GraphQL query `gapFinderPostMortem` (protected with `@Auth('gapFinder.judgment.access')` — the existing judgment permission is reused, no new permission is created) that aggregates the post-mortem metrics server-side through pure functions, so the view and any future consumer share one honest source of truth. All percentages MUST be rounded to the schema scale before being exposed, and any metric without data MUST be returned as `null` (sin-dato), never coerced to `0`.

#### Scenario: The query is permission-gated

- **WHEN** a caller without `gapFinder.judgment.access` requests `gapFinderPostMortem`
- **THEN** the request is rejected (401/403) and no data is returned

#### Scenario: Percentages are rounded to schema scale

- **WHEN** an aggregated return percentage would carry more digits than the schema scale allows
- **THEN** it is rounded to that scale before being exposed (no "exceeds precision" failure downstream)

### Requirement: Omission cost is measured on decision-level discards by category

The query SHALL compute omission cost from DISCARD decisions that have a 12-month `decision-review`, grouped by `decision.discardCategory`, reporting the mean `assetReturnPct` and `n` per category. A category with no matured 12-month review MUST report `n: 0` and a `null` mean (sin-dato), never a fabricated value. Idea-level triage discards (`investment-idea`) are NOT included (they lack `priceAtDecision` and a company link).

#### Scenario: A discard category with reviews reports its mean cost

- **WHEN** two VALUATION discards have 12-month reviews of +18% and +22%
- **THEN** the VALUATION group reports mean +20% and `n: 2`

#### Scenario: A category without matured reviews is sin-dato

- **WHEN** no DEBT discard has a matured 12-month review yet
- **THEN** the DEBT group reports `n: 0` and a `null` mean

### Requirement: Wait efficacy is derived from the watchlist lifecycle

The query SHALL derive wait efficacy for WAIT decisions from the linked watchlist-item lifecycle (the daily V5 surveillance is the honest continuous in-range observer), classifying each as reached-executed (item CONVERTED), reached-not-executed (item reached ALERTED then ARCHIVED — "the price came and you did not enter"), or not-reached (never ALERTED). It MUST NOT read a persisted `rangeReached` (v1 leaves it null) and MUST NOT fabricate a reached signal from a single price sample.

#### Scenario: Reached-but-not-executed is counted honestly

- **WHEN** a WAIT decision's watchlist item reached ALERTED and was later ARCHIVED without a position
- **THEN** it is counted as reached-not-executed

### Requirement: Positions P/L, post-sale return and hit-rate are aggregated with sin-dato alpha

The query SHALL aggregate closed-position `realizedPnl`/`realizedPnlPct` by `exitReason`, the post-sale return (comparing `realizedPnlPct` against the matured shadow `assetReturnPct` of the same decision), and the hit-rate by baremo cube (ENTER decisions joined to their `study.verdict`, fraction with a positive 12-month `assetReturnPct`, plus `n` per cube). Every alpha figure (`alphaVsSector`, `alphaVsMarket`) MUST be returned as `null` (sin-dato) because no Total-Return benchmark source exists, and any cube or comparison without data MUST be `null`, never `0`.

#### Scenario: Alpha is always sin-dato

- **WHEN** `gapFinderPostMortem` returns the positions P/L block
- **THEN** its `alphaVsSector` and `alphaVsMarket` are `null` regardless of realized P/L

#### Scenario: Hit-rate by cube is computed from matured reviews

- **WHEN** three ENTER decisions in the "highly undervalued" cube have 12-month reviews, two positive
- **THEN** that cube reports a hit-rate of 2/3 and `n: 3`

#### Scenario: A cube with no matured reviews is sin-dato

- **WHEN** no ENTER decision in the "fairly valued" cube has a matured 12-month review
- **THEN** that cube reports a `null` rate (not `0`)
