# Spec: gap-finder-source-ports

Se añade el contrato `HistoricalPriceProvider` (con token, capacidad `CAPABILITY.QUOTES`) y el modelo canónico `CanonicalHistoricalPrice` a los puertos intra-BC.

## MODIFIED Requirements

### Requirement: Capability-scoped source ports with typed tokens

The system SHALL define intra-BC ports in `@app/gap-finder/sources/infrastructure/ports/` — a base `SourceAdapter` contract (id, capabilities, healthcheck) and per-capability provider contracts: `FundamentalsProvider.getAnnualFinancials(assetId, years, asOf?)`, `EstimatesProvider.getEstimates(assetId)`, `PeersProvider.getPeers(assetId)`, `ProfileProvider.getProfile(assetId)`, `FxRateProvider.getFxRate(base, quote, date)` (bound to `CAPABILITY.MACRO_SERIES`), and `HistoricalPriceProvider.getPriceSeries(ticker, from, to)` (bound to `CAPABILITY.QUOTES`) — each with a Symbol injection token (per HR-FLOWS-001/sap-integration precedent, complies HR-BRIDGES-001 by NOT living in @bridges: no cross-BC consumer exists).

#### Scenario: Consumers depend on ports, not adapters

- **WHEN** the ingestion service is instantiated
- **THEN** it receives providers via their Symbol tokens and compiles without importing any FMP- or FRED-specific type

#### Scenario: HistoricalPriceProvider is a capability-scoped port

- **WHEN** the ports barrel is inspected
- **THEN** it exports a `HistoricalPriceProvider` contract and a `GAP_FINDER_HISTORICAL_PRICE_PROVIDER` Symbol token bound to `CAPABILITY.QUOTES`, alongside the existing per-capability providers

### Requirement: Canonical domain models at the port boundary

The system SHALL define canonical models (`CanonicalAnnualFinancials` with filingDate, `CanonicalEstimateVintage` with estimateDate, `AssetProfile` with cik/isin/fiscalYearEnd/reportingCurrency, `AssetId`, `CanonicalFxRate` with baseCurrency/quoteCurrency/rateDate/rate/source, and `CanonicalHistoricalPrice` with priceDate/close/marketCap/source) returned by all providers, with normalization (units, ISO dates, uppercased currency codes) performed INSIDE adapters, and adapters SHALL NOT write to the database.

#### Scenario: Adapter returns canonical data without persisting

- **WHEN** a provider method resolves
- **THEN** it returns canonical models only and no repository or connection is invoked by the adapter (verifiable: adapters have no repository dependencies)

#### Scenario: CanonicalHistoricalPrice carries an ISO date and optional market cap

- **WHEN** the FMP historical-price adapter maps a wire EOD observation
- **THEN** it returns a `CanonicalHistoricalPrice` with an ISO `priceDate`, a numeric `close`, and `marketCap` set when the historical market-cap payload covers that date (null otherwise), without touching any repository
