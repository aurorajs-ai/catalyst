/**
 * Raw FMP wire DTOs — adapter-internal, never exported past `sources/infrastructure/adapters/fmp/`.
 * Only the fields the mappers actually read are declared; FMP's real payloads carry many more.
 *
 * Shape: FMP **stable API** (`https://financialmodelingprep.com/stable`, `?symbol=` query param).
 * The legacy `/api/v3` shape (path-param ticker, `fillingDate` typo, `calendarYear`, embedded
 * ratios, `peersList`) is GONE for subscriptions created after 2025-08-31 — captured live
 * 2026-07-05, see adapter README.
 */
export interface FmpIncomeStatementDto {
  date: string;
  /** Stable API: fiscal year as a STRING (legacy `calendarYear`). */
  fiscalYear: string;
  /** Stable API fixed the legacy `fillingDate` typo. */
  filingDate: string;
  /**
   * Currency this STATEMENT is reported in (ISO 4217, e.g. "USD", "JPY") — design D10 (amendment):
   * the authoritative currency for FX conversion, distinct from `FmpProfileDto.currency` (the
   * ADR's quote/trading currency, which is USD for foreign companies cross-listed on NYSE/NASDAQ).
   */
  reportedCurrency: string;
  revenue: number;
  grossProfit: number;
  ebitda: number;
  ebit: number;
  operatingIncome: number;
  incomeBeforeTax: number;
  incomeTaxExpense: number;
  netIncome: number;
  weightedAverageShsOutDil: number;
}

export interface FmpBalanceSheetDto {
  date: string;
  cashAndCashEquivalents: number;
  totalDebt: number;
  netDebt: number;
  totalStockholdersEquity: number;
}

export interface FmpCashFlowDto {
  date: string;
  freeCashFlow: number;
}

export interface FmpKeyMetricsDto {
  date: string;
  fiscalYear: string;
  returnOnInvestedCapital: number;
  returnOnEquity: number;
}

export interface FmpAnalystEstimateDto {
  symbol: string;
  /** Target fiscal period end (e.g. "2030-09-27") — NOT the estimate capture date. */
  date: string;
  revenueLow: number;
  revenueHigh: number;
  revenueAvg: number;
  epsAvg: number;
  epsHigh?: number;
  epsLow?: number;
  numAnalystsRevenue: number;
}

/** Stable API: one object PER PEER (legacy shape was `[{ symbol, peersList: [...] }]`). */
export interface FmpStockPeersDto {
  symbol: string;
  companyName?: string;
  price?: number;
  mktCap?: number;
}

export interface FmpProfileDto {
  symbol: string;
  companyName: string;
  currency: string;
  cik: string;
  isin: string;
  sector: string;
  industry: string;
  country: string;
  price?: number;
  marketCap?: number;
}

/**
 * `/stable/historical-price-eod` — one row per trading day, `?symbol=&from=&to=` (design D7 of
 * add-gap-finder-historical-price). FMP's real payload carries OHLCV + VWAP; only `close` is read.
 */
export interface FmpHistoricalPriceEodDto {
  symbol: string;
  date: string;
  close: number;
}

/**
 * `/stable/historical-market-capitalization` — a SEPARATE endpoint from the EOD series (design
 * D7: FMP does not embed market cap in the price series), aligned onto it BY DATE in the mapper.
 */
export interface FmpHistoricalMarketCapDto {
  symbol: string;
  date: string;
  marketCap: number;
}
