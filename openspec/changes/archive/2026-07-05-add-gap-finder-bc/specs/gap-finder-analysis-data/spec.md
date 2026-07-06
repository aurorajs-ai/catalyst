# Spec: gap-finder-analysis-data

Identidad de empresas y datos financieros de análisis del BC `gap-finder`. Fuente normativa: `gap-finder/valuation-gap-tool-v2.md` §3 y PRD §4.5/§4.7 (gaps G1/G2).

## ADDED Requirements

### Requirement: Company aggregate with stable identity
The system SHALL provide a `GapFinderCompany` aggregate whose fields include ticker (unique), name, sector, industry, country, cik, isin, fiscalYearEnd and reportingCurrency, so that company identity survives ticker changes and delistings (gap G1 of the PRD).

#### Scenario: Create company via generated CRUD
- **WHEN** an authenticated user creates a company with ticker `ONDS` through the generated GraphQL mutation
- **THEN** the company persists with a uuid id and the ticker is enforced unique at the database level

#### Scenario: Unauthenticated access is rejected
- **WHEN** a request without a valid OAuth token calls any gap-finder company operation
- **THEN** the API rejects it with an authentication error (module generated with hasOAuth)

### Requirement: Ticker history tracks identity changes
The system SHALL provide a `GapFinderTickerHistory` aggregate child of company (companyId FK, ticker, validFrom, validTo) with an inverse navigation from company, so historical data remains attached to companyId when tickers change.

#### Scenario: Register a ticker change
- **WHEN** a ticker-history row is created for an existing company with validFrom and open validTo
- **THEN** it is retrievable from the company detail through the tickerHistory navigation

### Requirement: Peer group as pivot with metadata
The system SHALL provide a `GapFinderPeerGroup` aggregate with two many-to-one FKs to company — companyId (target company) and peerCompanyId (direct competitor) with distinct navigation fields — plus source enum (FMP_STOCK_PEERS, MANUAL, AI_RESEARCH) and isActive flag.

#### Scenario: Same company on both sides of different rows
- **WHEN** company A has peer B, and company B has peer A
- **THEN** both rows persist independently and each resolves its two company navigations correctly

### Requirement: Annual financials with point-in-time filing date
The system SHALL provide a `GapFinderAnnualFinancial` aggregate holding the 10-year series (revenue, ebitda, ebit, netIncome, fcf, totalDebt, netDebt, cash, equity, sharesOutstanding, margins, roic, roe), a filingDate field (knowledge date for backtesting, FR-31) and provenance (source, ingestedAt), with a composite unique index on (companyId, fiscalYear).

#### Scenario: Duplicate fiscal year rejected
- **WHEN** a second annual-financial row is created for the same companyId and fiscalYear
- **THEN** the database rejects it by the composite unique index

### Requirement: Analyst estimates are append-only vintages
The system SHALL provide a `GapFinderAnalystEstimate` aggregate where each capture is a new row keyed by estimateDate (vintage), and the generated API SHALL NOT expose bulk update or upsert operations (implements ADR-004 of the PRD; excludedOperations in the schema). The per-record updateById mutation remains generated — the CLI cannot exclude it today (design D6) — and append-only integrity is a data convention until the engine phase enforces it.

#### Scenario: Bulk update operations absent from generated API
- **WHEN** the GraphQL schema for analyst-estimate is introspected after generation
- **THEN** no bulk update or upsert mutation exists for the aggregate, while create and paginate do

### Requirement: Market share series per peer-group composition
The system SHALL provide a `GapFinderMarketShare` aggregate (companyId, peerGroupHash, fiscalYear, revenueSharePct) with a composite unique index on (companyId, peerGroupHash, fiscalYear), so share series are only comparable within the same peer-group composition.

#### Scenario: Same year different composition
- **WHEN** market-share rows exist for one company and fiscal year under two different peerGroupHash values
- **THEN** both rows coexist (the hash is part of the uniqueness)

### Requirement: Sentiment snapshots accumulate as a three-scope time series
The system SHALL provide a `GapFinderSentimentSnapshot` aggregate with scope enum (MARKET, SECTOR, ASSET), scopeKey, snapshotDate, the raw indicator fields of spec §3, compositeScore, percentile1y and raw json, unique on (scope, scopeKey, snapshotDate), without bulk update/upsert operations (time series is append-only as data convention; see design D6).

#### Scenario: One snapshot per scope, key and day
- **WHEN** a second snapshot is created for scope MARKET, scopeKey SP500 and the same snapshotDate
- **THEN** the database rejects it by the composite unique index
