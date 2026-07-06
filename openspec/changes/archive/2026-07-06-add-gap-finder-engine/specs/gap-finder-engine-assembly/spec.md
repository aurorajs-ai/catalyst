# Spec: gap-finder-engine-assembly

El ensamblador point-in-time del motor (design D1-D2): la única pieza con I/O, donde vive la semántica `asOfDate`.

## ADDED Requirements

### Requirement: EngineInput assembled from persisted data
The `EngineInputAssembler` SHALL build the EngineInput from the database via the BC's generated handlers — company identity, up to 10 years of annualFinancial per company, the latest applicable estimate vintage per company, the active peer group — plus a market snapshot (price, marketCap); the engine core SHALL receive only this assembled input (zero external calls from the core, PRD Fase 3 DoD).

#### Scenario: Missing peer data degrades, not aborts
- **WHEN** a peer in the group has no financials for some years
- **THEN** assembly completes with that peer's available data and the input annotates per-year composition for share/median computations

### Requirement: asOfDate is knowledge-date filtering in the assembler
When `asOfDate` is provided the assembler SHALL include only financials with `filingDate ≤ asOfDate` (rows with null filingDate are excluded and counted as degradation) and only vintages with `estimateDate ≤ asOfDate`, and SHALL require an explicit caller-provided market snapshot (today's live price must never leak into a counterfactual computation); without asOfDate the snapshot comes live from the ProfileProvider (implements FR-31; ADR-013: the 3b backtester runs this same engine with historical feeds).

#### Scenario: Filings after asOfDate excluded (DoD literal)
- **WHEN** assembly runs with asOfDate 2019-03-31 over a company whose fixtures contain filings before and after that date
- **THEN** the input contains only the rows filed on or before 2019-03-31

#### Scenario: asOfDate without market snapshot rejected
- **WHEN** compute is requested with asOfDate but no marketSnapshot
- **THEN** the request is rejected with a validation error explaining the requirement

### Requirement: Peer group hash as composition fingerprint
The assembler SHALL compute `peerGroupHash` as a stable hash of the active peer tickers sorted, so two studies are comparable only when their hash matches (feeds market_share persistence and delta attribution; implements the declared comparability rule).

#### Scenario: Hash stability and sensitivity
- **WHEN** the same peer set is hashed in different insertion orders, and then one peer is deactivated
- **THEN** the first two hashes are identical and the third differs
