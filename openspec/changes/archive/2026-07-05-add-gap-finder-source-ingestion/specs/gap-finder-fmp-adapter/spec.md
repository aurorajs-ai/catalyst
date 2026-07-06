# Spec: gap-finder-fmp-adapter

Implementación FMP de los puertos de fuentes (design D3-D4). FMP es la fuente principal del producto (spec funcional §2.1); su adaptador establece el patrón que las fuentes siguientes replican.

## ADDED Requirements

### Requirement: FMP adapter implements the source ports
The system SHALL provide an FMP adapter in `@app/gap-finder/sources/infrastructure/adapters/fmp/` implementing FundamentalsProvider (income/balance/cash-flow statements, 10 annual periods, merged into CanonicalAnnualFinancials with filingDate), EstimatesProvider (analyst-estimates with estimateDate), PeersProvider (stock-peers) and ProfileProvider (profile with cik/isin/fiscalYearEnd/reportingCurrency), bound to the port tokens via factory providers in the BC module.

#### Scenario: Fundamentals mapped from real wire shape
- **WHEN** the fundamentals mapper receives the recorded FMP fixtures for the reference ticker
- **THEN** it returns 10 CanonicalAnnualFinancials with revenue/ebitda/fcf/netDebt/sharesOutstanding/margins populated and filingDate taken from the source's fillingDate/acceptedDate

#### Scenario: Derived metrics computed when the source omits them
- **WHEN** an FMP payload lacks a modeled derived metric (e.g. roic)
- **THEN** the mapper computes it from the canonical formula (spec funcional §1) instead of emitting null silently, and the computation is unit-tested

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
