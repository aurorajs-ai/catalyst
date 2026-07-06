# gap-finder-engine-flow Specification

## Purpose
TBD - created by archiving change add-gap-finder-engine. Update Purpose after archive.
## Requirements
### Requirement: Compute endpoint protected by Catalyst auth
The system SHALL expose `POST /api/gap-finder/engine/compute` (body: ticker, asOfDate?, marketSnapshot?, force?) as a thin REST controller dispatching to a single composite handler `ComputeStudyHandler` (complies HR-FLOWS-001), protected by `@Auth` with new `gapFinder.engine.*` permissions seeded like previous phases', validating input in the handler (established 2a pattern) and mapping domain outcomes to HTTP: unknown/never-ingested company → 404 pointing to ingestion; NOT_RATED → 422 with the reasoned detail.

#### Scenario: Unauthenticated rejected
- **WHEN** the endpoint is called without a token
- **THEN** the request is rejected with an authentication error

#### Scenario: Company not ingested yields actionable 404
- **WHEN** compute is requested for a ticker with no company row
- **THEN** the response is 404 with a message indicating ingestion must run first

### Requirement: Live compute persists an immutable study snapshot
On a live compute (no asOfDate) the handler SHALL persist a NEW study row (never update — implements BR-GAPFINDER-004) with all quantitative fields, the verdict, `engineVersion`, and a `fullReport` JSONB populated per `plantilla-informe-estudio.md` for the quantitative sections (narrative/AI sections null until later phases), plus the `market_share` rows for the 5-year series keyed by peerGroupHash, and SHALL return the full traceable EngineResult (every headline number traceable to its breakdown — PRD O2).

#### Scenario: Compute over ingested real data
- **WHEN** an authorized compute runs for an ingested ticker (e.g. AAPL with its peers)
- **THEN** a study row exists with verdict, compositeScore, engineVersion and fullReport containing the gap_breakdown, and market_share rows exist for the years with data

#### Scenario: Absolute references honestly absent
- **WHEN** a study is computed with no market/sector absolute reference source available
- **THEN** sectorAvgPe and marketAvgPe persist as null and the result flags the missing absolute contrast (FR-18 honesty; no silent zeros)

### Requirement: Counterfactual compute does not pollute the study history
When `asOfDate` is provided the handler SHALL compute and return the result WITHOUT persisting a study (a counterfactual query is not part of the historical record; 3b persists its own backtest_result), and this behavior SHALL be explicit in the endpoint contract.

#### Scenario: asOfDate leaves no study row
- **WHEN** compute runs with asOfDate over an ingested ticker
- **THEN** the full result is returned and the study count for that company is unchanged

