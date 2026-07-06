import { CompanyFinancialsInput } from '../../models';
import { computeCompanyMultiples, getForwardEpsEstimate } from './company-multiples';

describe('computeCompanyMultiples', () => {
  const baseCompany: CompanyFinancialsInput = {
    ticker: 'ACME',
    marketSnapshot: { price: 50, marketCap: 5000, netDebt: 100 },
    annualFinancials: [
      { fiscalYear: 2023, revenue: 1000, ebitda: 200, fcf: 150, netDebt: 100, roic: 0.3 },
    ],
    estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-12-01', epsEstimate: 5 }],
  };

  it('computes all four multiples from the latest fiscal year + market snapshot (hand: EV=marketCap+netDebt=5100)', () => {
    const result = computeCompanyMultiples(baseCompany);

    expect(result.evEbitda).toBeCloseTo(5100 / 200, 10); // 25.5
    expect(result.evSales).toBeCloseTo(5100 / 1000, 10); // 5.1
    expect(result.pFcf).toBeCloseTo(5000 / 150, 10); // 33.3333...
    expect(result.peFwd).toBeCloseTo(50 / 5, 10); // 10
    expect(result.netDebtToEbitda).toBeCloseTo(100 / 200, 10); // 0.5
    expect(result.roic).toBe(0.3);
  });

  it('returns null evEbitda/evSales when marketCap is missing (EV not computable)', () => {
    const company: CompanyFinancialsInput = {
      ...baseCompany,
      marketSnapshot: { price: 50 },
    };

    const result = computeCompanyMultiples(company);

    expect(result.evEbitda).toBeNull();
    expect(result.evSales).toBeNull();
    expect(result.pFcf).toBeNull(); // pFcf needs marketCap too
  });

  it('returns null evEbitda and netDebtToEbitda when EBITDA is negative (non-computable denominator)', () => {
    const company: CompanyFinancialsInput = {
      ...baseCompany,
      annualFinancials: [{ fiscalYear: 2023, revenue: 1000, ebitda: -50, fcf: 150, netDebt: 100 }],
    };

    const result = computeCompanyMultiples(company);

    expect(result.evEbitda).toBeNull();
    expect(result.netDebtToEbitda).toBeNull();
    expect(result.evSales).not.toBeNull(); // revenue still positive
  });

  it('returns null pFcf when FCF is negative', () => {
    const company: CompanyFinancialsInput = {
      ...baseCompany,
      annualFinancials: [{ fiscalYear: 2023, revenue: 1000, ebitda: 200, fcf: -10, netDebt: 100 }],
    };

    expect(computeCompanyMultiples(company).pFcf).toBeNull();
  });

  it('picks the nearest FUTURE vintage (smallest targetFiscalYear after the latest actual year) for peFwd', () => {
    const company: CompanyFinancialsInput = {
      ...baseCompany,
      estimateVintages: [
        { targetFiscalYear: 2026, estimateDate: '2023-06-01', epsEstimate: 8 },
        { targetFiscalYear: 2024, estimateDate: '2023-12-01', epsEstimate: 5 },
      ],
    };

    expect(computeCompanyMultiples(company).peFwd).toBeCloseTo(50 / 5, 10);
  });

  it('picks the most recent estimateDate when two vintages target the same fiscal year', () => {
    const company: CompanyFinancialsInput = {
      ...baseCompany,
      estimateVintages: [
        { targetFiscalYear: 2024, estimateDate: '2023-01-01', epsEstimate: 4 },
        { targetFiscalYear: 2024, estimateDate: '2023-12-01', epsEstimate: 5 },
      ],
    };

    expect(computeCompanyMultiples(company).peFwd).toBeCloseTo(50 / 5, 10);
  });

  it('returns null peFwd when the forward EPS estimate is negative', () => {
    const company: CompanyFinancialsInput = {
      ...baseCompany,
      estimateVintages: [{ targetFiscalYear: 2024, estimateDate: '2023-12-01', epsEstimate: -1 }],
    };

    expect(computeCompanyMultiples(company).peFwd).toBeNull();
  });

  it('computes revenueCagr from a multi-year series (hand: 1000 -> 1331 over 3y = 10%)', () => {
    const company: CompanyFinancialsInput = {
      ...baseCompany,
      annualFinancials: [
        { fiscalYear: 2020, revenue: 1000, ebitda: 200, fcf: 150, netDebt: 100 },
        { fiscalYear: 2023, revenue: 1331, ebitda: 260, fcf: 190, netDebt: 100 },
      ],
    };

    const result = computeCompanyMultiples(company);

    expect(result.revenueCagr).not.toBeNull();
    expect(result.revenueCagr!.windowYears).toBe(3);
    expect(result.revenueCagr!.cagr).toBeCloseTo(0.1, 10);
  });

  it('returns a null revenueCagr with a single year of history', () => {
    expect(computeCompanyMultiples(baseCompany).revenueCagr).toBeNull();
  });

  it('returns null peFwd when price is not strictly positive (degraded snapshot must not inject a 0 multiple into peer medians)', () => {
    const company: CompanyFinancialsInput = {
      ...baseCompany,
      marketSnapshot: { price: 0 },
    };

    expect(computeCompanyMultiples(company).peFwd).toBeNull();
  });

  it('getForwardEpsEstimate returns the raw EPS estimate feeding peFwd (hand: eps=5, independent of price)', () => {
    expect(getForwardEpsEstimate(baseCompany)).toBe(5);
  });

  it('getForwardEpsEstimate returns null when there is no forward vintage', () => {
    const company: CompanyFinancialsInput = { ...baseCompany, estimateVintages: [] };

    expect(getForwardEpsEstimate(company)).toBeNull();
  });

  it('returns all nulls for a company with no annualFinancials at all', () => {
    const company: CompanyFinancialsInput = {
      ticker: 'EMPTY',
      marketSnapshot: { price: 10, marketCap: 100 },
      annualFinancials: [],
      estimateVintages: [],
    };

    const result = computeCompanyMultiples(company);

    expect(result.evEbitda).toBeNull();
    expect(result.evSales).toBeNull();
    expect(result.pFcf).toBeNull();
    expect(result.peFwd).toBeNull();
    expect(result.netDebtToEbitda).toBeNull();
    expect(result.roic).toBeNull();
    expect(result.revenueCagr).toBeNull();
  });
});
