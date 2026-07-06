# gap-finder-engine-assembly Specification

## Purpose
TBD - created by archiving change add-gap-finder-engine. Update Purpose after archive.
## Requirements
### Requirement: EngineInput assembled from persisted data
The `EngineInputAssembler` SHALL build the EngineInput from the database via the BC's generated handlers — company identity, up to 10 years of annualFinancial per company, the latest applicable estimate vintage per company, the active peer group — plus a market snapshot (price, marketCap); it SHALL thread each company's `reportingCurrency` and resolve, per annual point, the FX rate to `COMPARISON_CURRENCY` at that point's `fiscalPeriodEnd` (nearest business day on or before), attaching the RAW revenue plus its `currency` and `fxRate` to the input rather than a pre-converted figure; the engine core SHALL receive only this assembled input (zero external calls from the core, PRD Fase 3 DoD).

#### Scenario: Missing peer data degrades, not aborts
- **WHEN** a peer in the group has no financials for some years
- **THEN** assembly completes with that peer's available data and the input annotates per-year composition for share/median computations

#### Scenario: Raw revenue and FX rate threaded, not pre-converted
- **WHEN** a peer reports revenue in EUR and a fiscal-close FX rate exists
- **THEN** the assembled point carries `revenue` (EUR, unconverted), `currency = EUR` and `fxRate` (EUR→USD at fiscal close) as separate fields, so a later phase can replay with a different rate

#### Scenario: FX taken at fiscal close, never today
- **WHEN** assembly resolves the FX rate for a 2019 fiscal close
- **THEN** the rate used is the one dated on or before that 2019 close, never a current rate, mirroring the `filingDate ≤ asOfDate` discipline

### Requirement: asOfDate is knowledge-date filtering in the assembler

When `asOfDate` is provided the assembler SHALL include only financials with `filingDate ≤ asOfDate` (rows with null filingDate are excluded and counted as degradation) and only vintages with `estimateDate ≤ asOfDate`, and SHALL resolve each company's market snapshot point-in-time from the persisted `historical-price` aggregate (the row with `priceDate ≤ asOfDate` most recent for that company), treating any caller-provided market snapshot as an OPTIONAL OVERRIDE rather than a requirement — a persisted historical price is point-in-time correct by construction, so today's live price never leaks into a counterfactual computation; a company with no resolvable historical price and no override is annotated and degraded, never fabricated; without asOfDate the snapshot comes live from the ProfileProvider (implements FR-31; ADR-013: the 3b backtester runs this same engine with historical feeds).

#### Scenario: Filings after asOfDate excluded (DoD literal)

- **WHEN** assembly runs with asOfDate 2019-03-31 over a company whose fixtures contain filings before and after that date
- **THEN** the input contains only the rows filed on or before 2019-03-31

#### Scenario: asOfDate without caller snapshot resolves from historical price

- **WHEN** compute is requested with asOfDate but no marketSnapshot, and historical prices are ingested for the group
- **THEN** the assembler resolves each snapshot from the `historical-price` row with `priceDate ≤ asOfDate` most recent, and does NOT reject the request

#### Scenario: Peers no longer degrade to a zero price

- **WHEN** assembly runs with asOfDate over peers whose historical prices exist on or before that date
- **THEN** each such peer carries its real historical `close` (and `marketCap` when present) instead of the Fase-3 hardcoded `{ price: 0 }`, and only peers genuinely lacking a price are annotated in `peersWithoutSnapshot`

#### Scenario: Historical price snapshot never dated after asOf

- **WHEN** the assembler resolves a snapshot for asOfDate 2019-03-31
- **THEN** the row used is dated on or before 2019-03-31, never a later one, mirroring the `filingDate ≤ asOfDate` and FX `rateDate ≤ fecha` discipline

### Requirement: Peer group hash as composition fingerprint
The assembler SHALL compute `peerGroupHash` as a stable hash of the active peer tickers sorted, so two studies are comparable only when their hash matches (feeds market_share persistence and delta attribution; implements the declared comparability rule).

#### Scenario: Hash stability and sensitivity
- **WHEN** the same peer set is hashed in different insertion orders, and then one peer is deactivated
- **THEN** the first two hashes are identical and the third differs

