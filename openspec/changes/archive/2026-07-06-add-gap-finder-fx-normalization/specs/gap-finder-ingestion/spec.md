# Spec: gap-finder-ingestion

La ingesta persiste `fiscalPeriodEnd` en cada fila anual y, tras completar el grupo, resuelve y persiste las tasas FX que las divisas del target y sus peers necesitan (design D8, Opción B recomendada).

## MODIFIED Requirements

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
