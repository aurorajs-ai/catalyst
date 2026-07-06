# gap-finder-engine-core Specification

## Purpose
TBD - created by archiving change add-gap-finder-engine. Update Purpose after archive.
## Requirements
### Requirement: Pure deterministic calculation core
The engine core SHALL be pure functions with zero I/O (no NestJS, database, or HTTP imports in `engine/domain/`), where the same EngineInput and parameters always produce the same EngineResult, and ENGINE_VERSION plus every scoring parameter (multiple weights, thresholds, growth factor k, debt penalty rule, DCF constants) SHALL live in one versioned code unit — changing any parameter requires a version bump (implements the declared determinism rule; never runtime-mutable config).

#### Scenario: Determinism pinned by golden datasets
- **WHEN** the frozen EngineInput of each golden company (≥3 profiles: complete large-cap, no-earnings company, no-estimates micro-cap) is computed
- **THEN** the EngineResult matches the frozen expected output exactly, and any formula or parameter change breaks the comparison visibly in CI

### Requirement: Five-level scoring per normative methodology
The core SHALL implement §4: per-multiple gap vs peer MEDIAN (PER fwd, EV/EBITDA, EV/Sales, P/FCF), growth adjustment `gap − k·(CAGR_company − CAGR_peers)`, debt penalty when ND/EBITDA exceeds peer median + 1x, weighted composite score (0.35/0.30/0.25/0.10), and classification into the five verdicts at exact thresholds ±10%/±30%. Non-computable multiples (denominator ≤ 0) SHALL be excluded with their weight redistributed proportionally; with fewer than 2 computable multiples the result is NOT_RATED and no study is persisted.

#### Scenario: Threshold boundaries exact
- **WHEN** composite scores of −0.30, −0.10, +0.10 and +0.30 are classified
- **THEN** each lands in the verdict defined by §4's table boundaries, pinned by hand-computed tests

#### Scenario: Weight redistribution with negative EBITDA
- **WHEN** a company has negative EBITDA (EV/EBITDA non-computable)
- **THEN** the remaining multiples' weights are redistributed proportionally, the breakdown reports effective weights, and the score remains comparable

### Requirement: Fair value range with inverse DCF plausibility
The core SHALL compute §5's bear/base/bull range from EPS estimates and scenario-adjusted fair multiples (bull gated by quality: ROIC and growth above peer median), plus the inverse DCF: the 10-year FCF growth implied by the current price, compared against historical CAGR into a three-level plausibility flag. Without estimates the range SHALL be null with a stated reason while the scoring verdict remains intact.

#### Scenario: No estimates degrades range only
- **WHEN** a company has no analyst estimates
- **THEN** fairValue range is null with reason, and the composite score and verdict are still produced

### Requirement: Market share, relative debt, track record and delta
The core SHALL compute §7's 5-year revenue share within the peer group summing CURRENCY-NORMALIZED revenue — each company's `revenue · fxRate` in the common comparison currency, never raw amounts in mixed currencies — with per-year composition annotated (a peer whose currency has no FX rate is excluded from that year and annotated, never converted with a fabricated rate); and relative ND/EBITDA series (dimensionless ratio, no FX needed); §6's vintages-vs-actuals track record (deviation per year, consensus bias, suggested base-case haircut; `insufficientData: true` with fewer than 2 evaluable vintages); and the delta vs the previous study with attribution (price vs fundamentals vs peer-composition change, comparability declared broken when peerGroupHash differs). First study of a ticker SHALL yield delta null with reason.

#### Scenario: Mixed-currency peers normalized before summing
- **WHEN** the target reports in USD and a peer reports in EUR, each with its fiscal-close `fxRate`
- **THEN** the share denominator sums `revenue · fxRate` per peer in the common currency, so the EUR peer no longer distorts the ratio by its raw magnitude

#### Scenario: Peer without FX rate excluded from the year
- **WHEN** a peer has revenue but no resolvable `fxRate` for a fiscal year
- **THEN** that peer is excluded from that year's denominator and annotated, and no synthetic rate is used

#### Scenario: Insufficient vintages is a result, not an error
- **WHEN** track record runs with a single day of vintages (no fulfilled horizons)
- **THEN** the result carries insufficientData with zero haircut and the computation completes

### Requirement: Sentiment never enters the score
The core SHALL NOT read or accept sentiment inputs in any scoring or fair-value path (implements ADR-005 and the declared rule: sentiment is orthogonal context annotated by later phases).

#### Scenario: EngineInput carries no sentiment
- **WHEN** the EngineInput contract is inspected
- **THEN** it contains no sentiment fields, making contamination structurally impossible

