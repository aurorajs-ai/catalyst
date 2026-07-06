import { CompanyFinancialsInput } from '../models';
import { computeRelativeDebt } from './relative-debt';

describe('computeRelativeDebt (§7 — ND/EBITDA vs peer median, year by year)', () => {
  const target: CompanyFinancialsInput = {
    ticker: 'TARGET',
    marketSnapshot: { price: 1 },
    annualFinancials: [
      { fiscalYear: 2021, netDebt: 100, ebitda: 50 }, // 2.0
      { fiscalYear: 2022, netDebt: 120, ebitda: 60 }, // 2.0
      { fiscalYear: 2023, netDebt: 150, ebitda: 50 }, // 3.0
    ],
    estimateVintages: [],
  };

  const peerA: CompanyFinancialsInput = {
    ticker: 'PEER_A',
    marketSnapshot: { price: 1 },
    annualFinancials: [
      { fiscalYear: 2021, netDebt: 50, ebitda: 50 }, // 1.0
      { fiscalYear: 2022, netDebt: 60, ebitda: 60 }, // 1.0
      { fiscalYear: 2023, netDebt: 100, ebitda: 50 }, // 2.0
    ],
    estimateVintages: [],
  };

  // PEER_B has no 2022 data.
  const peerB: CompanyFinancialsInput = {
    ticker: 'PEER_B',
    marketSnapshot: { price: 1 },
    annualFinancials: [
      { fiscalYear: 2021, netDebt: 150, ebitda: 50 }, // 3.0
      { fiscalYear: 2023, netDebt: 200, ebitda: 50 }, // 4.0
    ],
    estimateVintages: [],
  };

  it('computes company and peer-median ND/EBITDA per year with a variable valid-peer count (hand-computed)', () => {
    const result = computeRelativeDebt(target, [peerA, peerB]);
    const byYear = new Map(result.map((entry) => [entry.fiscalYear, entry]));

    // 2021: company 2.0; peers [1.0, 3.0] -> median 2.0
    expect(byYear.get(2021)!.companyNetDebtToEbitda).toBeCloseTo(2.0, 10);
    expect(byYear.get(2021)!.peerMedianNetDebtToEbitda).toBeCloseTo(2.0, 10);
    expect(byYear.get(2021)!.validPeerCount).toBe(2);

    // 2022: company 2.0; only PEER_A valid [1.0] -> median 1.0
    expect(byYear.get(2022)!.companyNetDebtToEbitda).toBeCloseTo(2.0, 10);
    expect(byYear.get(2022)!.peerMedianNetDebtToEbitda).toBeCloseTo(1.0, 10);
    expect(byYear.get(2022)!.validPeerCount).toBe(1);

    // 2023: company 3.0; peers [2.0, 4.0] -> median 3.0
    expect(byYear.get(2023)!.companyNetDebtToEbitda).toBeCloseTo(3.0, 10);
    expect(byYear.get(2023)!.peerMedianNetDebtToEbitda).toBeCloseTo(3.0, 10);
    expect(byYear.get(2023)!.validPeerCount).toBe(2);
  });

  it('returns a null peer median when no peer has valid ND/EBITDA that year', () => {
    const result = computeRelativeDebt(target, []);

    expect(result.every((entry) => entry.peerMedianNetDebtToEbitda === null)).toBe(true);
    expect(result.every((entry) => entry.validPeerCount === 0)).toBe(true);
  });

  it('returns a null company ND/EBITDA when EBITDA is non-positive that year', () => {
    const negativeEbitdaTarget: CompanyFinancialsInput = {
      ...target,
      annualFinancials: [{ fiscalYear: 2021, netDebt: 100, ebitda: -50 }],
    };

    const result = computeRelativeDebt(negativeEbitdaTarget, [peerA]);

    expect(result[0].companyNetDebtToEbitda).toBeNull();
  });

  it('limits the series to the configured lookback (5 years), keeping the most recent', () => {
    const eightYearTarget: CompanyFinancialsInput = {
      ...target,
      annualFinancials: [
        { fiscalYear: 2016, netDebt: 10, ebitda: 10 },
        { fiscalYear: 2017, netDebt: 10, ebitda: 10 },
        { fiscalYear: 2018, netDebt: 10, ebitda: 10 },
        { fiscalYear: 2019, netDebt: 10, ebitda: 10 },
        { fiscalYear: 2020, netDebt: 10, ebitda: 10 },
        { fiscalYear: 2021, netDebt: 100, ebitda: 50 },
        { fiscalYear: 2022, netDebt: 120, ebitda: 60 },
        { fiscalYear: 2023, netDebt: 150, ebitda: 50 },
      ],
    };

    const result = computeRelativeDebt(eightYearTarget, [peerA, peerB]);

    expect(result).toHaveLength(5);
    expect(result.map((entry) => entry.fiscalYear).sort((a, b) => a - b)).toEqual([
      2019, 2020, 2021, 2022, 2023,
    ]);
  });
});
