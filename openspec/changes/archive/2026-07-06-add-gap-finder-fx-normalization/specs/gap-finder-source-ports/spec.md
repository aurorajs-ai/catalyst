# Spec: gap-finder-source-ports

Se añade el contrato `FxRateProvider` (con token) y el modelo canónico `CanonicalFxRate` a los puertos intra-BC, y FRED se registra como fuente en el registry junto a FMP.

## MODIFIED Requirements

### Requirement: Capability-scoped source ports with typed tokens
The system SHALL define intra-BC ports in `@app/gap-finder/sources/infrastructure/ports/` — a base `SourceAdapter` contract (id, capabilities, healthcheck) and per-capability provider contracts: `FundamentalsProvider.getAnnualFinancials(assetId, years, asOf?)`, `EstimatesProvider.getEstimates(assetId)`, `PeersProvider.getPeers(assetId)`, `ProfileProvider.getProfile(assetId)`, and `FxRateProvider.getFxRate(base, quote, date)` (bound to `CAPABILITY.MACRO_SERIES`) — each with a Symbol injection token (per HR-FLOWS-001/sap-integration precedent, complies HR-BRIDGES-001 by NOT living in @bridges: no cross-BC consumer exists).

#### Scenario: Consumers depend on ports, not adapters
- **WHEN** the ingestion service is instantiated
- **THEN** it receives providers via their Symbol tokens and compiles without importing any FMP- or FRED-specific type

#### Scenario: FxRateProvider is a capability-scoped port
- **WHEN** the ports barrel is inspected
- **THEN** it exports an `FxRateProvider` contract and a `GAP_FINDER_FX_RATE_PROVIDER` Symbol token alongside the existing per-capability providers

### Requirement: Canonical domain models at the port boundary
The system SHALL define canonical models (`CanonicalAnnualFinancials` with filingDate, `CanonicalEstimateVintage` with estimateDate, `AssetProfile` with cik/isin/fiscalYearEnd/reportingCurrency, `AssetId`, and `CanonicalFxRate` with baseCurrency/quoteCurrency/rateDate/rate/source) returned by all providers, with normalization (units, ISO dates, uppercased currency codes) performed INSIDE adapters, and adapters SHALL NOT write to the database.

#### Scenario: Adapter returns canonical data without persisting
- **WHEN** a provider method resolves
- **THEN** it returns canonical models only and no repository or connection is invoked by the adapter (verifiable: adapters have no repository dependencies)

#### Scenario: CanonicalFxRate normalizes currency codes
- **WHEN** the FRED adapter maps a wire FX observation
- **THEN** it returns a `CanonicalFxRate` with uppercased ISO 4217 `baseCurrency`/`quoteCurrency` and an ISO `rateDate`, without touching any repository

### Requirement: FMP registered as a source in the registry
The system SHALL seed `sourceRegistry` with the `fmp` source (code `fmp`, its capability list, isActive true, health UNKNOWN) AND the `fred` source (code `fred`, capabilities including `macro-series`, isActive true, health UNKNOWN — healthcheck wiring stays deferred to FR-36 and this deferral is documented).

#### Scenario: Both sources present after boot
- **WHEN** the backend boots with the change applied
- **THEN** `sourceRegistry` contains the `fmp` row (fundamentals/estimates/peers/profile) and the `fred` row (macro-series), both isActive true and health UNKNOWN
