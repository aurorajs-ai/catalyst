# Spec: gap-finder-fmp-adapter

El adaptador FMP implementa además `HistoricalPriceProvider` (serie de precios EOD + market cap histórico de la API `/stable`), sumando la capacidad `QUOTES` a su lista.

## MODIFIED Requirements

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
