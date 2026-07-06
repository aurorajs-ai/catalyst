# gap-finder-fmp-adapter Specification

## Purpose
TBD - created by archiving change add-gap-finder-source-ingestion. Update Purpose after archive.
## Requirements
### Requirement: FMP adapter implements the source ports

The system SHALL provide an FMP adapter in `@app/gap-finder/sources/infrastructure/adapters/fmp/` implementing FundamentalsProvider (income/balance/cash-flow statements, 10 annual periods, merged into CanonicalAnnualFinancials with filingDate, the statement `date` captured as `fiscalPeriodEnd`, and the reported currency captured as `currency`), EstimatesProvider (analyst-estimates with estimateDate), PeersProvider (stock-peers), ProfileProvider (profile with cik/isin/fiscalYearEnd/reportingCurrency), and HistoricalPriceProvider (end-of-day price series plus historical market capitalization from the `/stable` API, merged per date into CanonicalHistoricalPrice, adding `CAPABILITY.QUOTES` to the adapter's capability list), bound to the port tokens via factory providers in the BC module.

#### Scenario: Fundamentals mapped from real wire shape

- **WHEN** the fundamentals mapper receives the recorded FMP fixtures for the reference ticker
- **THEN** it returns 10 CanonicalAnnualFinancials with revenue/ebitda/fcf/netDebt/sharesOutstanding/margins populated, filingDate taken from the source's fillingDate/acceptedDate, and `fiscalPeriodEnd` taken from the statement `date`

#### Scenario: Historical price series mapped with optional market cap

- **WHEN** the historical-price mapper receives a recorded `/stable` EOD series and a recorded historical market-cap payload for the same ticker and window
- **THEN** it returns one CanonicalHistoricalPrice per business day with `priceDate` and `close`, and `marketCap` aligned by date when the market-cap payload covers it (null when it does not), the ticker having travelled as the `symbol` query parameter

#### Scenario: Historical price requests reuse the resilient client

- **WHEN** the FMP historical-price call is made
- **THEN** it goes through the shared `FmpHttpClient` (backoff on 429/5xx, explicit timeout, typed failure mapping, inert without `FMP_API_KEY`), never a bespoke HTTP path

### Requirement: Resilient HTTP client with typed failure mapping
The FMP HTTP client SHALL read `FMP_API_KEY` from environment (adapter stays inert without it — no boot crash), apply explicit timeouts, retry with exponential backoff on 429/5xx (1 initial attempt + up to 3 retries = max 4 calls), and map failures to the typed source errors (429 exhausted → SourceRateLimitedError; 404 → SourceNotFoundError; network/5xx exhausted → SourceDownError).

#### Scenario: Backoff on rate limit then success
- **WHEN** FMP responds 429 twice and 200 on the third attempt
- **THEN** the call succeeds and the delays between attempts grow exponentially (verified with fake timers)

#### Scenario: Missing API key degrades, not crashes
- **WHEN** the backend boots without FMP_API_KEY
- **THEN** the application starts normally and any ingestion attempt fails with SourceDownError identifying the unconfigured source

### Requirement: Tests run on recorded fixtures, never against the live API
The adapter test suite SHALL use recorded JSON fixtures per endpoint (committed, key-scrubbed, capture procedure documented in the adapter README) with HttpService mocked; no test SHALL perform network I/O (NFR-09).

#### Scenario: Suite passes offline
- **WHEN** `pnpm --filter aurora-back test -- --testPathPattern=gap-finder` runs without network access
- **THEN** all adapter and mapper tests pass using fixtures only

