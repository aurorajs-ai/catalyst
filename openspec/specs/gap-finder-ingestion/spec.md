# gap-finder-ingestion Specification

## Purpose
TBD - created by archiving change add-gap-finder-source-ingestion. Update Purpose after archive.
## Requirements
### Requirement: Ticker ingestion populates Fase 1 tables end-to-end
The system SHALL provide an ingestion service that, given a ticker, resolves company identity (G1: find by ticker or create from profile with cik/isin/fiscalYearEnd/reportingCurrency — history always hangs off companyId), upserts 10 years of annualFinancial idempotently on (companyId, fiscalYear) with filingDate, `fiscalPeriodEnd`, currency and source, INSERTs an append-only analystEstimate vintage with today's estimateDate (ADR-004 — never update), and persists the seed peer group with source FMP_STOCK_PEERS, then repeats identity+financials+estimates for each peer; after the group is assembled it SHALL resolve and persist idempotently the FX rates needed to convert every distinct reporting currency in the group to `COMPARISON_CURRENCY` at the fiscal-close dates present.

#### Scenario: Fresh ticker ingested completely
- **WHEN** ingestion runs for a ticker unknown to the system with 4 known peers
- **THEN** company rows exist for target and peers, each with up to 10 annualFinancial rows (each carrying fiscalPeriodEnd and currency) and one estimate vintage, and peerGroup links target to each peer

#### Scenario: FX rates persisted for the group's currencies
- **WHEN** ingestion completes for a group where the target reports in USD and one peer reports in EUR
- **THEN** the `fx_rate` table holds the resolved (EUR, USD, fiscalClose) rates for the fiscal-close dates encountered, deduplicated across peers sharing a currency, and no row is duplicated on a forced re-ingest

#### Scenario: Vintages accumulate, never mutate
- **WHEN** ingestion runs twice for the same ticker on different days (force on the second)
- **THEN** two estimate vintages exist per company with distinct estimateDate values and the first is unmodified

### Requirement: Seven-day cache with explicit force
The ingestion SHALL skip refetching a company whose latest annualFinancial.ingestedAt is under 7 days old unless `force` is passed, reporting the company as cached in the response summary (protects FMP rate limits; PRD pipeline caché).

#### Scenario: Recent company skipped
- **WHEN** ingestion runs for a ticker ingested 2 days ago without force
- **THEN** no source call is made for that company and the summary marks it cached

### Requirement: Quarantine at the ingestion boundary (G3)
The ingestion SHALL validate canonical data against domain plausibility rules (contiguous fiscal years, plausible magnitudes, >10x year-over-year jumps flagged, critical fields present) BEFORE persisting; a violation SHALL persist the full payload and violated rule to ingestionQuarantine and exclude the row from analytical tables — silent discard is prohibited (declared business rule for `gap-finder/ingestion-quarantine`).

#### Scenario: Corrupt series quarantined noisily
- **WHEN** a fixture with an implausible magnitude jump is ingested
- **THEN** the offending row lands in ingestionQuarantine with its rule name and full payload, the clean rows persist normally, and the response summary counts the quarantined row

### Requirement: Per-peer degradation (FR-18)
The ingestion SHALL continue when a peer fails persistently (typed source error after retries), recording the peer as degraded in the response summary; a degraded peer group is a result, not a failure.

#### Scenario: One peer down, ingestion completes
- **WHEN** one of four peers consistently raises SourceDownError
- **THEN** the other three ingest fully, the response lists the failed peer as degraded, and the HTTP status is still success

### Requirement: REST trigger protected by Catalyst auth
The system SHALL expose `POST /api/gap-finder/ingestion/ingest` (body: ticker, force?, peerOverrides?) as a thin REST controller dispatching to a single composite handler (complies HR-FLOWS-001 — dispatch lives in the handler, never duplicated in transports), protected by `@Auth` with new `gapFinder.ingestion.*` permissions seeded like Fase 1's (manual role↔permission assignment per project convention), returning a synchronous summary (ingested / cached / quarantined / degraded per company).

#### Scenario: Unauthenticated rejected
- **WHEN** the endpoint is called without a token
- **THEN** the request is rejected with an authentication error

#### Scenario: Authorized ingestion returns summary
- **WHEN** an account with gapFinder.ingestion.create calls the endpoint for a valid ticker
- **THEN** the response summarizes per-company outcome (ingested/cached/quarantined counts, degraded peers)

