# Spec: gap-finder-source-ports

Contratos de fuentes por capacidad del BC `gap-finder` (PRD §4.3 NORMATIVO, adaptado a puertos intra-BC según design D1-D2). Los adaptadores son intercambiables detrás de estos puertos: añadir una fuente no toca el core (O5).

## ADDED Requirements

### Requirement: Capability-scoped source ports with typed tokens
The system SHALL define intra-BC ports in `@app/gap-finder/sources/infrastructure/ports/` — a base `SourceAdapter` contract (id, capabilities, healthcheck) and per-capability provider contracts: `FundamentalsProvider.getAnnualFinancials(assetId, years, asOf?)`, `EstimatesProvider.getEstimates(assetId)`, `PeersProvider.getPeers(assetId)`, `ProfileProvider.getProfile(assetId)` — each with a Symbol injection token (per HR-FLOWS-001/sap-integration precedent, complies HR-BRIDGES-001 by NOT living in @bridges: no cross-BC consumer exists).

#### Scenario: Consumers depend on ports, not adapters
- **WHEN** the ingestion service is instantiated
- **THEN** it receives providers via their Symbol tokens and compiles without importing any FMP-specific type

### Requirement: Canonical domain models at the port boundary
The system SHALL define canonical models (`CanonicalAnnualFinancials` with filingDate, `CanonicalEstimateVintage` with estimateDate, `AssetProfile` with cik/isin/fiscalYearEnd/reportingCurrency, `AssetId`) returned by all providers, with normalization (units, ISO dates) performed INSIDE adapters, and adapters SHALL NOT write to the database.

#### Scenario: Adapter returns canonical data without persisting
- **WHEN** a provider method resolves
- **THEN** it returns canonical models only and no repository or connection is invoked by the adapter (verifiable: adapters have no repository dependencies)

### Requirement: Point-in-time asOf parameter in fundamentals contract
The `FundamentalsProvider` contract SHALL accept an optional `asOf` date so implementations return only data whose filingDate is on or before that date (FR-31 dependency for backtesting; knowledge date is filing date, never fiscal close).

#### Scenario: asOf filters by filing date
- **WHEN** `getAnnualFinancials(id, 10, asOf=2019-03-31)` is called on an implementation with data filed after that date
- **THEN** the returned series excludes every row whose filingDate is later than 2019-03-31

### Requirement: Typed source errors
The system SHALL define typed errors — `SourceRateLimitedError`, `SourceNotFoundError`, `SourceDownError` — thrown by adapters so the ingestion layer can degrade per-peer and quarantine appropriately without string-matching messages.

#### Scenario: Unknown ticker yields typed error
- **WHEN** a provider is asked for a ticker the source does not know
- **THEN** it throws `SourceNotFoundError` (not a generic Error or axios error leak)

### Requirement: FMP registered as a source in the registry
The system SHALL seed `sourceRegistry` with the `fmp` source (code `fmp`, its capability list, isActive true, health UNKNOWN — healthcheck wiring is deferred to Fase 2b/FR-36 and this deferral is documented).

#### Scenario: Seed present after boot
- **WHEN** the backend boots with the change applied
- **THEN** `sourceRegistry` contains the `fmp` row with capabilities including fundamentals, estimates, peers and profile
