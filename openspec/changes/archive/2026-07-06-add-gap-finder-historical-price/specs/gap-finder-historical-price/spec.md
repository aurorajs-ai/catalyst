# Spec: gap-finder-historical-price

El sourcing point-in-time de precios históricos (fuente FMP `QUOTES`, agregado `historical-price`) y la resolución del snapshot de mercado a la fecha `asOf` en el ensamblador (design D1-D8). Es la fontanería fundacional del backtesting (FR-31 / ADR-013): entrega la fuente y la resolución del snapshot; el runner walk-forward es una fase posterior.

## ADDED Requirements

### Requirement: Historical prices sourced from FMP via a resilient provider

The system SHALL provide an FMP historical-price adapter implementing a new `HistoricalPriceProvider` port bound to `CAPABILITY.QUOTES`, whose HTTP calls reuse `FmpHttpClient` against the `/stable` API (ticker travels as the `symbol` query parameter), stay inert without `FMP_API_KEY` (no boot crash), retry with exponential backoff on 429/5xx, and map failures to the existing typed source errors (`SourceRateLimitedError`, `SourceNotFoundError`, `SourceDownError`); the port exposes `getPriceSeries(ticker, from, to)` returning canonical rows so a whole window is fetched once rather than one call per date.

#### Scenario: Price series mapped from real wire shape

- **WHEN** the historical-price mapper receives recorded `/stable` fixtures for the reference ticker over a date range
- **THEN** it returns one `CanonicalHistoricalPrice` per business day with `priceDate` and `close` populated, `marketCap` set when the historical market-cap payload covers that date and left null otherwise, and no repository is touched

#### Scenario: Missing FMP key degrades, not crashes

- **WHEN** the backend boots without `FMP_API_KEY`
- **THEN** the application starts normally and any historical-price fetch fails with `SourceDownError` identifying the unconfigured source, never a boot crash

#### Scenario: Tests run on recorded fixtures, never the live API

- **WHEN** the historical-price adapter suite runs offline with `HttpService` mocked and committed key-scrubbed fixtures
- **THEN** all adapter and mapper tests pass with no network I/O

### Requirement: Historical prices persisted idempotently by resolved date

The system SHALL persist historical prices into the `historical-price` aggregate keyed uniquely by `(companyId, priceDate)`, deduplicating by the `priceDate` the SOURCE returns (the real business day), never by a requested range or date, so re-ingesting the same window never duplicates a row; each row records `close`, optional `marketCap`, `source` and `ingestedAt`.

#### Scenario: Re-ingestion does not duplicate price rows

- **WHEN** ingestion resolves the same ticker's historical window twice (e.g. an overlapping backfill)
- **THEN** exactly one `historical_price` row exists per `(companyId, priceDate)` and none is duplicated

#### Scenario: Identity keyed by company, not ticker

- **WHEN** a company's ticker changes but its `companyId` is stable
- **THEN** its historical-price rows remain keyed by `companyId`, consistent with `annual-financial`, so the series survives a ticker rename

### Requirement: asOf market snapshot resolved point-in-time from historical price

The assembler SHALL resolve each company's market snapshot in `asOfDate` mode from the persisted `historical-price` aggregate — the row whose `priceDate` is the most recent on or before `asOfDate` for that `companyId` — and MUST NOT use a price dated after `asOfDate`; today's live price never applies to a counterfactual computation, mirroring the FX `rateDate ≤ fecha` discipline (BR-GAPFINDER-013).

#### Scenario: Weekend asOf uses the prior business day

- **WHEN** an `asOfDate` falls on a Saturday with no `historical_price` row that day
- **THEN** the resolved snapshot is the most recent row dated on or before that Saturday (the Friday close), never a later Monday value

#### Scenario: Peers priced from history, no longer zeroed

- **WHEN** a study is computed with `asOfDate` over a peer group whose historical prices have been ingested
- **THEN** each peer with a resolvable historical price carries its real `close` (and `marketCap` when present), replacing the Fase-3 hardcoded `{ price: 0 }`

#### Scenario: No historical price degrades honestly, never fabricated

- **WHEN** a peer has no `historical_price` row on or before `asOfDate`
- **THEN** the peer is annotated as without-snapshot (as in Fase 3) and NO price is fabricated for it

### Requirement: Caller market snapshot is an optional override in asOf mode

The system SHALL treat the caller-provided `marketSnapshot` as an optional override in `asOfDate` mode — used when supplied, otherwise the snapshot is resolved from persisted historical price — relaxing the Fase-3 rule that required it, because a persisted historical price is point-in-time correct by construction; only when the target has neither a resolvable historical price nor a caller override is the study unpriceable and that is stated, never fabricated.

#### Scenario: asOf without caller snapshot succeeds from history

- **WHEN** compute runs with `asOfDate` and no `marketSnapshot`, and the target has a historical price on or before that date
- **THEN** the computation proceeds using the resolved historical snapshot, and no `MissingMarketSnapshotError` is thrown

#### Scenario: Caller override wins over history

- **WHEN** compute runs with `asOfDate` and an explicit `marketSnapshot`
- **THEN** the caller's snapshot is used for the target, overriding the persisted historical price

#### Scenario: Target unpriceable is stated, not faked

- **WHEN** the target has neither a resolvable historical price on or before `asOfDate` nor a caller override
- **THEN** the study is reported as unpriceable (degraded / not rated) with a stated reason, and no price is fabricated
