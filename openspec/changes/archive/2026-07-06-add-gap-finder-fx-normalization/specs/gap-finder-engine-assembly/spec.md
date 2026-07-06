# Spec: gap-finder-engine-assembly

El ensamblador propaga la divisa de reporte de cada empresa y resuelve la tasa FX point-in-time al cierre fiscal de cada punto anual, metiéndola CRUDA en el `EngineInput` (design D2-D3) para que el motor puro haga la aritmética y Fase 3b pueda reproducir con tasas históricas.

## MODIFIED Requirements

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
