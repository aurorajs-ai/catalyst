import balanceSheets from '../__fixtures__/balance-sheet-statement.json';
import cashFlows from '../__fixtures__/cash-flow-statement.json';
import incomeStatements from '../__fixtures__/income-statement.json';
import keyMetrics from '../__fixtures__/key-metrics.json';
import { mapFmpAnnualFinancials } from './fmp-annual-financials.mapper';

describe('mapFmpAnnualFinancials', () => {
  const wire = { incomeStatements, balanceSheets, cashFlows, keyMetrics };
  const mostRecentYear = Number(incomeStatements[0].fiscalYear);

  it('returns 10 CanonicalAnnualFinancials with the fields populated from the real wire shape', () => {
    const result = mapFmpAnnualFinancials(wire, { ticker: 'AAPL' }, 'fmp');

    expect(result).toHaveLength(10);
    for (const row of result) {
      expect(row.assetId.ticker).toBe('AAPL');
      expect(row.source).toBe('fmp');
      expect(row.revenue).toBeGreaterThan(0);
      expect(row.ebitda).toBeGreaterThan(0);
      expect(row.fcf).toBeDefined();
      expect(row.netDebt).toBeDefined();
      expect(row.sharesOutstanding).toBeGreaterThan(0);
    }
  });

  it('maps filingDate straight from the wire (stable API fixed the legacy fillingDate typo)', () => {
    const result = mapFmpAnnualFinancials(wire, { ticker: 'AAPL' }, 'fmp');

    const mostRecent = result.find((row) => row.fiscalYear === mostRecentYear);
    expect(mostRecent?.filingDate).toBe(incomeStatements[0].filingDate);
  });

  it('captures fiscalPeriodEnd from the statement date — distinct from the later filingDate (G1)', () => {
    const result = mapFmpAnnualFinancials(wire, { ticker: 'AAPL' }, 'fmp');

    const mostRecent = result.find((row) => row.fiscalYear === mostRecentYear);
    expect(mostRecent?.fiscalPeriodEnd).toBe(incomeStatements[0].date);
    expect(mostRecent?.fiscalPeriodEnd).not.toBe(mostRecent?.filingDate);
  });

  it('maps reportedCurrency from the income-statement wire, uppercased (D10 — the per-statement, authoritative currency)', () => {
    const result = mapFmpAnnualFinancials(wire, { ticker: 'AAPL' }, 'fmp');

    const mostRecent = result.find((row) => row.fiscalYear === mostRecentYear);
    expect(incomeStatements[0].reportedCurrency).toBe('USD');
    expect(mostRecent?.reportedCurrency).toBe('USD');
  });

  it('uppercases a lowercase reportedCurrency from the wire', () => {
    const wireWithLowercase = {
      ...wire,
      incomeStatements: [
        { ...incomeStatements[0], reportedCurrency: 'jpy' },
        ...incomeStatements.slice(1),
      ],
    };

    const result = mapFmpAnnualFinancials(wireWithLowercase, { ticker: 'SONY' }, 'fmp');
    const mostRecent = result.find((row) => row.fiscalYear === mostRecentYear);

    expect(mostRecent?.reportedCurrency).toBe('JPY');
  });

  it('computes margins from the statements, ROUNDED to the schema scale of 4 decimals — the stable API no longer embeds ratios', () => {
    const result = mapFmpAnnualFinancials(wire, { ticker: 'AAPL' }, 'fmp');
    const mostRecent = result.find((row) => row.fiscalYear === mostRecentYear)!;
    const raw = incomeStatements[0];

    // GapFinderAnnualFinancialFieldSchema declares decimals [10,4] for ratio fields —
    // full-float precision is REJECTED by @ApplySchema at ingestion (verified live).
    expect(mostRecent.grossMargin).toBe(Number((raw.grossProfit / raw.revenue).toFixed(4)));
    expect(mostRecent.ebitdaMargin).toBe(Number((raw.ebitda / raw.revenue).toFixed(4)));
    expect(mostRecent.netMargin).toBe(Number((raw.netIncome / raw.revenue).toFixed(4)));

    // Golden value, computed BY HAND from the committed AAPL FY2025 fixture (F8c):
    // grossProfit 195,201,000,000 / revenue 416,161,000,000 = 0.46905... → 0.4691.
    // Unlike the recomputed expectations above, this one cannot silently drift with the code.
    expect(mostRecent.grossMargin).toBe(0.4691);
  });

  it('uses roic/roe from key-metrics when the source provides them, rounded to 4 decimals', () => {
    const result = mapFmpAnnualFinancials(wire, { ticker: 'AAPL' }, 'fmp');
    const mostRecent = result.find((row) => row.fiscalYear === mostRecentYear)!;
    const rawMetric = keyMetrics.find((metric) => metric.date === incomeStatements[0].date)!;

    expect(mostRecent.roic).toBe(Number(rawMetric.returnOnInvestedCapital.toFixed(4)));
    expect(mostRecent.roe).toBe(Number(rawMetric.returnOnEquity.toFixed(4)));
  });

  it('computes roic/roe from the canonical formula when key-metrics omits a year', () => {
    const oldestIncome = incomeStatements[incomeStatements.length - 1];
    const keyMetricsWithoutOldest = keyMetrics.filter(
      (metric) => metric.date !== oldestIncome.date,
    );

    const result = mapFmpAnnualFinancials(
      { ...wire, keyMetrics: keyMetricsWithoutOldest },
      { ticker: 'AAPL' },
      'fmp',
    );
    const oldest = result.find((row) => row.fiscalYear === Number(oldestIncome.fiscalYear))!;
    const rawBalance = balanceSheets.find((row) => row.date === oldestIncome.date)!;

    const taxRate = oldestIncome.incomeTaxExpense / oldestIncome.incomeBeforeTax;
    const nopat = oldestIncome.ebit * (1 - taxRate);
    const investedCapital =
      rawBalance.totalDebt + rawBalance.totalStockholdersEquity - rawBalance.cashAndCashEquivalents;
    const expectedRoic = Number((nopat / investedCapital).toFixed(4));
    const expectedRoe = Number(
      (oldestIncome.netIncome / rawBalance.totalStockholdersEquity).toFixed(4),
    );

    expect(oldest.roic).toBeCloseTo(expectedRoic, 4);
    expect(oldest.roe).toBeCloseTo(expectedRoe, 4);
  });

  it("computed roe degrades to undefined on negative equity (real case: McDonald's) instead of a meaningless negative ratio (F6)", () => {
    const income = {
      ...incomeStatements[0],
      fiscalYear: '2030',
      date: '2030-09-30',
      filingDate: '2030-11-01',
    };
    const negativeEquityBalance = {
      date: '2030-09-30',
      cashAndCashEquivalents: 10_000,
      totalDebt: 50_000,
      netDebt: 40_000,
      totalStockholdersEquity: -5_000,
    };
    const cashFlow = { date: '2030-09-30', freeCashFlow: 1_000 };

    const [row] = mapFmpAnnualFinancials(
      {
        incomeStatements: [income],
        balanceSheets: [negativeEquityBalance],
        cashFlows: [cashFlow],
        keyMetrics: [], // force the computed fallback
      },
      { ticker: 'MCD' },
      'fmp',
    );

    expect(row.roe).toBeUndefined();
  });

  it('computed roic degrades to undefined on zero invested capital instead of dividing by zero (F6)', () => {
    const income = {
      ...incomeStatements[0],
      fiscalYear: '2030',
      date: '2030-09-30',
      filingDate: '2030-11-01',
    };
    const zeroInvestedCapitalBalance = {
      date: '2030-09-30',
      cashAndCashEquivalents: 50_000,
      totalDebt: 45_000,
      netDebt: -5_000,
      totalStockholdersEquity: 5_000, // debt + equity - cash = 0
    };
    const cashFlow = { date: '2030-09-30', freeCashFlow: 1_000 };

    const [row] = mapFmpAnnualFinancials(
      {
        incomeStatements: [income],
        balanceSheets: [zeroInvestedCapitalBalance],
        cashFlows: [cashFlow],
        keyMetrics: [],
      },
      { ticker: 'MCD' },
      'fmp',
    );

    expect(row.roic).toBeUndefined();
  });

  it('throws when a fiscal year is missing its balance-sheet or cash-flow counterpart', () => {
    const brokenWire = {
      incomeStatements,
      balanceSheets: balanceSheets.slice(1),
      cashFlows,
      keyMetrics,
    };

    expect(() => mapFmpAnnualFinancials(brokenWire, { ticker: 'AAPL' }, 'fmp')).toThrow(
      /balance-sheet|cash-flow/i,
    );
  });
});
