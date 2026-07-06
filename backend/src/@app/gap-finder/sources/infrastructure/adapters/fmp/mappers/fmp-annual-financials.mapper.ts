import {
  BuildAssetIdInput,
  buildCanonicalAnnualFinancials,
  CanonicalAnnualFinancials,
} from '@app/gap-finder/sources/domain';
import {
  FmpBalanceSheetDto,
  FmpCashFlowDto,
  FmpIncomeStatementDto,
  FmpKeyMetricsDto,
} from './fmp-wire.types';

export interface FmpAnnualFinancialsWire {
  incomeStatements: FmpIncomeStatementDto[];
  balanceSheets: FmpBalanceSheetDto[];
  cashFlows: FmpCashFlowDto[];
  /** May omit years — the mapper falls back to computing roic/roe when a year is missing. */
  keyMetrics: FmpKeyMetricsDto[];
}

const FALLBACK_TAX_RATE = 0.21;

/**
 * A ratio over a non-positive (or non-finite) denominator is economically meaningless —
 * negative equity is a REAL case (e.g. McDonald's) — so the metric degrades to undefined
 * (nullable in `GapFinderAnnualFinancialFieldSchema`) instead of emitting a bogus value (F6).
 */
function isValidDenominator(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

/** ROIC = NOPAT / invested capital, NOPAT = EBIT × (1 − effective tax rate) — spec funcional §1.3. */
function computeRoic(
  income: FmpIncomeStatementDto,
  balanceSheet: FmpBalanceSheetDto,
): number | undefined {
  const taxRate =
    income.incomeBeforeTax > 0
      ? income.incomeTaxExpense / income.incomeBeforeTax
      : FALLBACK_TAX_RATE;
  const nopat = income.ebit * (1 - taxRate);
  const investedCapital =
    balanceSheet.totalDebt +
    balanceSheet.totalStockholdersEquity -
    balanceSheet.cashAndCashEquivalents;

  if (!isValidDenominator(investedCapital)) {
    return undefined;
  }

  return Number((nopat / investedCapital).toFixed(4));
}

function computeRoe(
  income: FmpIncomeStatementDto,
  balanceSheet: FmpBalanceSheetDto,
): number | undefined {
  if (!isValidDenominator(balanceSheet.totalStockholdersEquity)) {
    return undefined;
  }

  return Number((income.netIncome / balanceSheet.totalStockholdersEquity).toFixed(4));
}

/**
 * All ratio fields are rounded to 4 decimals: `GapFinderAnnualFinancialFieldSchema` declares
 * `decimals: [10, 4]` and `@ApplySchema` REJECTS full-float precision at ingestion
 * ("exceeds precision of 10 digits" — hit live during the Fase 2a smoke).
 */
function toRatioScale(value: number): number {
  return Number(value.toFixed(4));
}

/** The stable API dropped the embedded ratios — margins are always computed here (§1.3). */
function computeMargin(numerator: number, revenue: number): number | undefined {
  if (revenue <= 0) {
    return undefined;
  }
  return toRatioScale(numerator / revenue);
}

/**
 * Merges FMP's 3 annual statements (+ optional key-metrics) into canonical rows, one per fiscal
 * year. Statements are matched by `date` (fiscal period end), not array index, because FMP does
 * not contractually guarantee identical ordering across endpoints.
 */
export function mapFmpAnnualFinancials(
  wire: FmpAnnualFinancialsWire,
  assetId: BuildAssetIdInput,
  source: string,
): CanonicalAnnualFinancials[] {
  return wire.incomeStatements.map((income) => {
    const balanceSheet = wire.balanceSheets.find((row) => row.date === income.date);
    const cashFlow = wire.cashFlows.find((row) => row.date === income.date);

    if (!balanceSheet || !cashFlow) {
      throw new Error(
        `FMP annual-financials mapper: missing balance-sheet/cash-flow counterpart for date "${income.date}".`,
      );
    }

    const keyMetric = wire.keyMetrics.find((row) => row.date === income.date);

    return buildCanonicalAnnualFinancials({
      assetId,
      fiscalYear: Number(income.fiscalYear),
      filingDate: income.filingDate,
      fiscalPeriodEnd: income.date,
      reportedCurrency: income.reportedCurrency,
      source,
      revenue: income.revenue,
      ebitda: income.ebitda,
      ebit: income.ebit,
      netIncome: income.netIncome,
      fcf: cashFlow.freeCashFlow,
      totalDebt: balanceSheet.totalDebt,
      netDebt: balanceSheet.netDebt,
      cash: balanceSheet.cashAndCashEquivalents,
      equity: balanceSheet.totalStockholdersEquity,
      sharesOutstanding: income.weightedAverageShsOutDil,
      grossMargin: computeMargin(income.grossProfit, income.revenue),
      ebitdaMargin: computeMargin(income.ebitda, income.revenue),
      netMargin: computeMargin(income.netIncome, income.revenue),
      roic: keyMetric
        ? toRatioScale(keyMetric.returnOnInvestedCapital)
        : computeRoic(income, balanceSheet),
      roe: keyMetric ? toRatioScale(keyMetric.returnOnEquity) : computeRoe(income, balanceSheet),
    });
  });
}
