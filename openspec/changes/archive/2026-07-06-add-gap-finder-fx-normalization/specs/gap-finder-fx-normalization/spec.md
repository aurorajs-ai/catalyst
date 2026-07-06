# Spec: gap-finder-fx-normalization

El sourcing point-in-time de tipos de cambio y la conversión de ingresos a una divisa común (design D1-D9). FRED entra como quinta fuente EXCLUSIVAMENTE como proveedor de FX; la aritmética de conversión vive en el motor puro, el sourcing aquí.

## ADDED Requirements

### Requirement: FX rates sourced from FRED via a resilient provider
The system SHALL provide a `FredAdapter` implementing a new `FxRateProvider` port bound to `CAPABILITY.MACRO_SERIES`, whose HTTP client reads `FRED_API_KEY` from environment (adapter stays inert without it — no boot crash), applies explicit timeouts, retries with exponential backoff on 429/5xx (1 initial attempt + up to 3 retries), and maps failures to the existing typed source errors (`SourceRateLimitedError`, `SourceNotFoundError`, `SourceDownError`); FRED provides FX rates only and no other capability.

#### Scenario: Missing FRED key degrades, not crashes
- **WHEN** the backend boots without `FRED_API_KEY`
- **THEN** the application starts normally and any FX resolution attempt fails with `SourceDownError` identifying the unconfigured source, never a boot crash

#### Scenario: Backoff on rate limit then success
- **WHEN** FRED responds 429 twice and 200 on the third attempt
- **THEN** the call succeeds and the delays between attempts grow exponentially (verified with fake timers)

#### Scenario: Tests run on recorded fixtures, never the live API
- **WHEN** the FRED adapter suite runs offline with `HttpService` mocked and committed key-scrubbed fixtures
- **THEN** all adapter and mapper tests pass with no network I/O

### Requirement: FX rates persisted idempotently, point-in-time
The system SHALL persist FX rates into the `fx-rate` aggregate keyed uniquely by `(baseCurrency, quoteCurrency, rateDate)`, so re-ingesting the same currency and date never duplicates a row, and each row records `rate`, `source` and `ingestedAt` for freshness auditing.

#### Scenario: Re-ingestion does not duplicate FX rows
- **WHEN** ingestion resolves the same `(EUR, USD, 2023-09-30)` rate twice (e.g. two peers report in EUR, or a forced re-ingest)
- **THEN** exactly one `fx_rate` row exists for that base/quote/date and it is not duplicated

### Requirement: FX resolved at fiscal close with nearest-business-day lookup
The assembler SHALL resolve each annual point's FX rate by the row whose `rateDate` is the most recent on or before that point's `fiscalPeriodEnd` for the requested `(base, quote)` pair, and MUST NOT use a rate dated after the fiscal close — today's live rate never applies to a historical revenue figure.

#### Scenario: Weekend fiscal close uses the prior business day
- **WHEN** a fiscal close falls on a Saturday with no FRED datum that day
- **THEN** the resolved rate is the most recent one dated on or before that Saturday (the Friday value), never a later Monday value

#### Scenario: asOf composes with fiscal close in backtesting
- **WHEN** FX is resolved under an `asOfDate` earlier than a rate's publication
- **THEN** only rates with `rateDate ≤ min(fiscalPeriodEnd, asOfDate)` are eligible, so no future-published rate leaks into a counterfactual computation

### Requirement: Currencies without FX coverage degrade and are annotated
The system SHALL exclude from the market-share computation any peer whose reporting currency has no resolvable FX rate for the requested pair, annotating the exclusion, and SHALL NEVER fabricate a rate (no default 1.0, no interpolation, no substitute currency); when the target itself lacks coverage for a year that year's `revenueSharePct` is null with a stated reason.

#### Scenario: Peer without FRED coverage excluded, not faked
- **WHEN** a peer reports in a currency FRED does not cover (e.g. TWD) and no `fx_rate` row exists for the pair
- **THEN** that peer is dropped from the year's share denominator and annotated as degraded, and no synthetic rate is invented

### Requirement: Comparison currency is configurable
The system SHALL read the common comparison currency from the `COMPARISON_CURRENCY` environment variable (default `USD`); this is an assembly-time setting, not a scoring parameter, so changing it does NOT bump `ENGINE_VERSION`.

#### Scenario: Default comparison currency is USD
- **WHEN** `COMPARISON_CURRENCY` is unset
- **THEN** FX resolution and market-share normalization target USD as the common currency
