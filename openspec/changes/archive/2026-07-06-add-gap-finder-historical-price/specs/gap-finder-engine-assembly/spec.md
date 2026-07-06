# Spec: gap-finder-engine-assembly

El ensamblador resuelve el snapshot de mercado en modo `asOf` desde el agregado persistido `historical-price` (point-in-time, `priceDate ≤ asOfDate` más reciente), y la exigencia de un `marketSnapshot` del llamante se relaja a override opcional (design D4-D6). El motor puro NO cambia — sin bump de `ENGINE_VERSION` (design D9).

## MODIFIED Requirements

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
