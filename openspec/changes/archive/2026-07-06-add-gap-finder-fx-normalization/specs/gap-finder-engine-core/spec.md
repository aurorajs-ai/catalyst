# Spec: gap-finder-engine-core

La cuota de mercado de §7 suma ingresos NORMALIZADOS a la divisa común (`revenue · fxRate`), corrigiendo el bug G2 de mezcla de divisas. El cambio de fórmula exige bump de `ENGINE_VERSION` y regeneración de golden en el mismo commit (BR-GAPFINDER-010).

## MODIFIED Requirements

### Requirement: Market share, relative debt, track record and delta
The core SHALL compute §7's 5-year revenue share within the peer group summing CURRENCY-NORMALIZED revenue — each company's `revenue · fxRate` in the common comparison currency, never raw amounts in mixed currencies — with per-year composition annotated (a peer whose currency has no FX rate is excluded from that year and annotated, never converted with a fabricated rate); and relative ND/EBITDA series (dimensionless ratio, no FX needed); §6's vintages-vs-actuals track record (deviation per year, consensus bias, suggested base-case haircut; `insufficientData: true` with fewer than 2 evaluable vintages); and the delta vs the previous study with attribution (price vs fundamentals vs peer-composition change, comparability declared broken when peerGroupHash differs). First study of a ticker SHALL yield delta null with reason.

#### Scenario: Mixed-currency peers normalized before summing
- **WHEN** the target reports in USD and a peer reports in EUR, each with its fiscal-close `fxRate`
- **THEN** the share denominator sums `revenue · fxRate` per peer in the common currency, so the EUR peer no longer distorts the ratio by its raw magnitude

#### Scenario: Peer without FX rate excluded from the year
- **WHEN** a peer has revenue but no resolvable `fxRate` for a fiscal year
- **THEN** that peer is excluded from that year's denominator and annotated, and no synthetic rate is used

#### Scenario: Insufficient vintages is a result, not an error
- **WHEN** track record runs with a single day of vintages (no fulfilled horizons)
- **THEN** the result carries insufficientData with zero haircut and the computation completes
