# Spec: gap-finder-fmp-adapter

El adaptador FMP amplía su mapeo de fundamentales para capturar `fiscalPeriodEnd` (del `date` del statement) y la divisa reportada, que G1+G2 necesitan para la conversión FX point-in-time.

## MODIFIED Requirements

### Requirement: FMP adapter implements the source ports
The system SHALL provide an FMP adapter in `@app/gap-finder/sources/infrastructure/adapters/fmp/` implementing FundamentalsProvider (income/balance/cash-flow statements, 10 annual periods, merged into CanonicalAnnualFinancials with filingDate, the statement `date` captured as `fiscalPeriodEnd`, and the reported currency captured as `currency`), EstimatesProvider (analyst-estimates with estimateDate), PeersProvider (stock-peers) and ProfileProvider (profile with cik/isin/fiscalYearEnd/reportingCurrency), bound to the port tokens via factory providers in the BC module.

#### Scenario: Fundamentals mapped from real wire shape
- **WHEN** the fundamentals mapper receives the recorded FMP fixtures for the reference ticker
- **THEN** it returns 10 CanonicalAnnualFinancials with revenue/ebitda/fcf/netDebt/sharesOutstanding/margins populated, filingDate taken from the source's fillingDate/acceptedDate, and `fiscalPeriodEnd` taken from the statement `date`

#### Scenario: Fiscal period end and currency captured
- **WHEN** the mapper processes an FMP income statement whose `date` is `2023-09-30` and whose `reportedCurrency` is `USD`
- **THEN** the resulting CanonicalAnnualFinancials carries `fiscalPeriodEnd = 2023-09-30` (distinct from the later filingDate) and `currency = USD`

#### Scenario: Derived metrics computed when the source omits them
- **WHEN** an FMP payload lacks a modeled derived metric (e.g. roic)
- **THEN** the mapper computes it from the canonical formula (spec funcional §1) instead of emitting null silently, and the computation is unit-tested
