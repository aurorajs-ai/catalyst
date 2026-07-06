import { CompanyFinancialsInput } from '../models';
import { computeMarketShare } from './market-share';

describe('computeMarketShare (§7 — revenue share within the peer group)', () => {
  // Every point below is USD with fxRate 1 — single-currency scenario (Fase 2b's assembler
  // always threads currency/fxRate; these fixtures pin the pre-FX formula's behavior for the
  // trivial same-currency case, exercised separately from the FX-normalization describe below).
  const target: CompanyFinancialsInput = {
    ticker: 'TARGET',
    marketSnapshot: { price: 1 },
    annualFinancials: [
      { fiscalYear: 2021, revenue: 100, currency: 'USD', fxRate: 1 },
      { fiscalYear: 2022, revenue: 110, currency: 'USD', fxRate: 1 },
      { fiscalYear: 2023, revenue: 120, currency: 'USD', fxRate: 1 },
    ],
    estimateVintages: [],
    currency: 'USD',
  };

  const peerA: CompanyFinancialsInput = {
    ticker: 'PEER_A',
    marketSnapshot: { price: 1 },
    annualFinancials: [
      { fiscalYear: 2021, revenue: 200, currency: 'USD', fxRate: 1 },
      { fiscalYear: 2022, revenue: 210, currency: 'USD', fxRate: 1 },
      { fiscalYear: 2023, revenue: 220, currency: 'USD', fxRate: 1 },
    ],
    estimateVintages: [],
    currency: 'USD',
  };

  // PEER_B has no 2022 data -> composition varies by year.
  const peerB: CompanyFinancialsInput = {
    ticker: 'PEER_B',
    marketSnapshot: { price: 1 },
    annualFinancials: [
      { fiscalYear: 2021, revenue: 300, currency: 'USD', fxRate: 1 },
      { fiscalYear: 2023, revenue: 320, currency: 'USD', fxRate: 1 },
    ],
    estimateVintages: [],
    currency: 'USD',
  };

  it('computes the share per year as companyRevenue / sum(peer revenue), annotating composition (§7 exact formula)', () => {
    const result = computeMarketShare(target, [peerA, peerB]);
    const byYear = new Map(result.map((entry) => [entry.fiscalYear, entry]));

    // 2021: both peers present, sum = 200+300 = 500 -> share = 100/500*100 = 20%
    expect(byYear.get(2021)!.revenueSharePct).toBeCloseTo(20, 8);
    expect(byYear.get(2021)!.peersIncluded.sort()).toEqual(['PEER_A', 'PEER_B']);

    // 2022: only PEER_A present, sum = 210 -> share = 110/210*100 = 52.380952...%
    expect(byYear.get(2022)!.revenueSharePct).toBeCloseTo((110 / 210) * 100, 8);
    expect(byYear.get(2022)!.peersIncluded).toEqual(['PEER_A']);

    // 2023: both peers present, sum = 220+320 = 540 -> share = 120/540*100 = 22.222...%
    expect(byYear.get(2023)!.revenueSharePct).toBeCloseTo((120 / 540) * 100, 8);
    expect(byYear.get(2023)!.peersIncluded.sort()).toEqual(['PEER_A', 'PEER_B']);
  });

  it('returns null revenueSharePct with a reason when NO peer has data for a fiscal year', () => {
    const targetWithExtraYear: CompanyFinancialsInput = {
      ...target,
      annualFinancials: [...target.annualFinancials, { fiscalYear: 2024, revenue: 130 }],
    };

    const result = computeMarketShare(targetWithExtraYear, [peerA, peerB]);
    const year2024 = result.find((entry) => entry.fiscalYear === 2024)!;

    expect(year2024.revenueSharePct).toBeNull();
    expect(year2024.peersIncluded).toEqual([]);
    expect(year2024.reason).toBeDefined();
  });

  it('limits the series to the configured lookback (5 years), keeping the most recent', () => {
    const eightYearTarget: CompanyFinancialsInput = {
      ...target,
      annualFinancials: [
        { fiscalYear: 2016, revenue: 60 },
        { fiscalYear: 2017, revenue: 70 },
        { fiscalYear: 2018, revenue: 80 },
        { fiscalYear: 2019, revenue: 90 },
        { fiscalYear: 2020, revenue: 95 },
        { fiscalYear: 2021, revenue: 100 },
        { fiscalYear: 2022, revenue: 110 },
        { fiscalYear: 2023, revenue: 120 },
      ],
    };

    const result = computeMarketShare(eightYearTarget, [peerA, peerB]);

    expect(result).toHaveLength(5);
    expect(result.map((entry) => entry.fiscalYear).sort((a, b) => a - b)).toEqual([
      2019, 2020, 2021, 2022, 2023,
    ]);
  });

  it('returns years in ascending fiscal-year order', () => {
    const result = computeMarketShare(target, [peerA, peerB]);

    expect(result.map((entry) => entry.fiscalYear)).toEqual([2021, 2022, 2023]);
  });
});

describe('computeMarketShare — currency normalization (Fase 2b, design D2/BR-GAPFINDER-013)', () => {
  it('sums peer revenue AS `revenue · fxRate` in the common currency — a EUR peer no longer distorts by raw magnitude', () => {
    // Hand-computed: target USD revenue 100. peerEur reports 100 EUR with fxRate 1.10
    // (EUR→USD) → contributes 100 × 1.10 = 110 USD. peerUsd reports 100 USD, fxRate 1 → 100 USD.
    // Denominator = 110 + 100 = 210. Share = 100 / 210 × 100 = 47.619047619...%.
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, currency: 'USD', fxRate: 1 }],
      estimateVintages: [],
      currency: 'USD',
    };
    const peerEur: CompanyFinancialsInput = {
      ticker: 'PEER_EUR',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, currency: 'EUR', fxRate: 1.1 }],
      estimateVintages: [],
      currency: 'EUR',
    };
    const peerUsd: CompanyFinancialsInput = {
      ticker: 'PEER_USD',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, currency: 'USD', fxRate: 1 }],
      estimateVintages: [],
      currency: 'USD',
    };

    const result = computeMarketShare(target, [peerEur, peerUsd]);
    const year2023 = result.find((entry) => entry.fiscalYear === 2023)!;

    expect(year2023.revenueSharePct).toBeCloseTo((100 / 210) * 100, 8);
    expect(year2023.peersIncluded.sort()).toEqual(['PEER_EUR', 'PEER_USD']);

    // Regression pin: WITHOUT the fix, raw (unconverted) sum would be 100+100=200 →
    // share 50% — a materially different (wrong) number. The FX-normalized share must differ.
    const rawUnconvertedShare = (100 / 200) * 100;
    expect(year2023.revenueSharePct).not.toBeCloseTo(rawUnconvertedShare, 4);
  });

  it('excludes a peer that has revenue but NO fxRate for that year — annotated, no synthetic rate used', () => {
    // Hand-computed: peerB (fxRate undefined) is dropped entirely from the year; only peerA
    // (USD, fxRate 1) counts → denominator = 200. Share = 100 / 200 × 100 = 50%.
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, currency: 'USD', fxRate: 1 }],
      estimateVintages: [],
      currency: 'USD',
    };
    const peerA: CompanyFinancialsInput = {
      ticker: 'PEER_A',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 200, currency: 'USD', fxRate: 1 }],
      estimateVintages: [],
      currency: 'USD',
    };
    const peerBNoFxRate: CompanyFinancialsInput = {
      ticker: 'PEER_B',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 500, currency: 'TWD' }], // no fxRate — no coverage
      estimateVintages: [],
      currency: 'TWD',
    };

    const result = computeMarketShare(target, [peerA, peerBNoFxRate]);
    const year2023 = result.find((entry) => entry.fiscalYear === 2023)!;

    expect(year2023.revenueSharePct).toBeCloseTo(50, 8);
    expect(year2023.peersIncluded).toEqual(['PEER_A']);
  });

  it('yields revenueSharePct: null with a reason when the TARGET itself has revenue but no fxRate for that year', () => {
    const targetNoFxRate: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, currency: 'TWD' }], // no coverage
      estimateVintages: [],
      currency: 'TWD',
    };
    const peerA: CompanyFinancialsInput = {
      ticker: 'PEER_A',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 200, currency: 'USD', fxRate: 1 }],
      estimateVintages: [],
      currency: 'USD',
    };

    const result = computeMarketShare(targetNoFxRate, [peerA]);
    const year2023 = result.find((entry) => entry.fiscalYear === 2023)!;

    expect(year2023.revenueSharePct).toBeNull();
    expect(year2023.peersIncluded).toEqual([]);
    expect(year2023.reason).toBeDefined();
  });

  it('a same-currency point with fxRate 1 behaves exactly like the pre-FX formula (backward-compatible arithmetic)', () => {
    // Hand-computed: 100/(210+190)*100 = 25%.
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 100, currency: 'USD', fxRate: 1 }],
      estimateVintages: [],
      currency: 'USD',
    };
    const peerA: CompanyFinancialsInput = {
      ticker: 'PEER_A',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 210, currency: 'USD', fxRate: 1 }],
      estimateVintages: [],
      currency: 'USD',
    };
    const peerB: CompanyFinancialsInput = {
      ticker: 'PEER_B',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2023, revenue: 190, currency: 'USD', fxRate: 1 }],
      estimateVintages: [],
      currency: 'USD',
    };

    const result = computeMarketShare(target, [peerA, peerB]);
    const year2023 = result.find((entry) => entry.fiscalYear === 2023)!;

    expect(year2023.revenueSharePct).toBeCloseTo(25, 10);
  });
});
