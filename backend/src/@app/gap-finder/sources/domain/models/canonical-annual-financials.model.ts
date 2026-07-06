import { AssetId, BuildAssetIdInput, buildAssetId } from './asset-id.model';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Canonical, source-agnostic annual financials row (PRD §4.3 `AnnualFinancials`).
 * `filingDate` is the point-in-time knowledge date (never the fiscal close) — it is what
 * makes `FundamentalsProvider.getAnnualFinancials(..., asOf)` usable for backtesting (FR-31).
 */
export interface CanonicalAnnualFinancials {
  assetId: AssetId;
  fiscalYear: number;
  filingDate: string;
  /**
   * Fiscal period end (ISO date, e.g. "2023-09-30") — the FISCAL CLOSE of the reporting period,
   * captured from the statement's own `date` field. Distinct from `filingDate` (publication date,
   * months later) and from `fiscalYear` (just the year). This is the anchor for FX point-in-time
   * lookups (design D3/G1): the correct rate to convert this row's revenue is the one at THIS
   * date, never today's. Optional because older sources/backfills may not have captured it yet.
   */
  fiscalPeriodEnd?: string;
  /**
   * Currency of THIS statement (ISO 4217, e.g. "JPY", "USD"), captured from the source's
   * `reportedCurrency` field (design D10, amendment — smoke finding). This is the AUTHORITATIVE
   * currency for FX conversion: distinct from `company.reportingCurrency`, which for ADRs
   * (foreign companies cross-listed on NYSE/NASDAQ) is the quote/trading currency, not the
   * currency the company actually reports its financials in. Optional because older
   * sources/backfills may not have captured it yet.
   */
  reportedCurrency?: string;
  source: string;
  revenue?: number;
  ebitda?: number;
  ebit?: number;
  netIncome?: number;
  fcf?: number;
  totalDebt?: number;
  netDebt?: number;
  cash?: number;
  equity?: number;
  sharesOutstanding?: number;
  grossMargin?: number;
  ebitdaMargin?: number;
  netMargin?: number;
  roic?: number;
  roe?: number;
}

export interface BuildCanonicalAnnualFinancialsInput extends Omit<
  CanonicalAnnualFinancials,
  'assetId'
> {
  assetId: BuildAssetIdInput;
}

export function buildCanonicalAnnualFinancials(
  input: BuildCanonicalAnnualFinancialsInput,
): CanonicalAnnualFinancials {
  if (!Number.isInteger(input.fiscalYear) || input.fiscalYear <= 0) {
    throw new Error(
      `CanonicalAnnualFinancials: fiscalYear must be a positive integer, got ${input.fiscalYear}.`,
    );
  }

  if (!ISO_DATE_PATTERN.test(input.filingDate)) {
    throw new Error(
      `CanonicalAnnualFinancials: filingDate must be an ISO date (yyyy-MM-dd), got "${input.filingDate}".`,
    );
  }

  if (input.source.trim().length === 0) {
    throw new Error('CanonicalAnnualFinancials: source must not be empty.');
  }

  return {
    ...input,
    assetId: buildAssetId(input.assetId),
    reportedCurrency: input.reportedCurrency?.trim().toUpperCase() || undefined,
  };
}
