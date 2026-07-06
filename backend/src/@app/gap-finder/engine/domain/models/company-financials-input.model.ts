/**
 * Market snapshot for a single company at the moment of the study (or, in `asOfDate` mode, at
 * the caller-provided historical point — design D2). `netDebt` feeds enterprise value
 * (`marketCap + netDebt`) when computing EV-based multiples.
 */
export interface MarketSnapshot {
  price: number;
  marketCap?: number;
  netDebt?: number;
}

/**
 * One fiscal year of canonical annual financials, shaped independently from
 * `sources/domain/models/CanonicalAnnualFinancials` (design decision, documented in
 * `engine/domain/README` — see block 1 report): the engine core must stay decoupled from the
 * ingestion BC's wire model so a golden fixture can be authored as a flat, self-contained JSON
 * without pulling in `AssetId`/source-provenance concerns irrelevant to calculation.
 */
export interface AnnualFinancialsPoint {
  fiscalYear: number;
  filingDate?: string | null;
  revenue?: number;
  ebitda?: number;
  ebit?: number;
  netIncome?: number;
  fcf?: number;
  netDebt?: number;
  sharesOutstanding?: number;
  roic?: number;
  /**
   * Reporting currency of THIS point (Fase 2b, design D2) — raw, unconverted `revenue` stays as
   * reported. Preserved separately from `fxRate` so a later phase (backtesting, ADR-013) can
   * replay with a different historical rate without re-ingesting.
   */
  currency?: string;
  /**
   * `currency → COMPARISON_CURRENCY` at this point's fiscal close, resolved point-in-time by the
   * assembler (design D3: most recent `rateDate ≤ fiscalPeriodEnd`, composed with `asOfDate` in
   * backtesting mode). Undefined when no FX coverage exists for the pair/date — `market-share.ts`
   * excludes the point from that year's computation rather than fabricate a rate (D5/FR-18).
   */
  fxRate?: number;
}

/** One analyst-estimate vintage, scoped to what the engine needs (forward EPS + track record). */
export interface EstimateVintagePoint {
  targetFiscalYear: number;
  estimateDate: string;
  epsEstimate?: number;
  revenueEstimate?: number;
}

/** Everything the engine needs about one company: target or peer, same shape (design D1). */
export interface CompanyFinancialsInput {
  ticker: string;
  marketSnapshot: MarketSnapshot;
  /** Ascending by fiscalYear, up to 10 years (assembler's responsibility to order/trim). */
  annualFinancials: AnnualFinancialsPoint[];
  /** All applicable vintages (assembler already filtered by `estimateDate ≤ asOfDate`). */
  estimateVintages: EstimateVintagePoint[];
  /** Company's reporting currency (Fase 2b, design D2) — threaded from `company.reportingCurrency`. */
  currency?: string;
}
