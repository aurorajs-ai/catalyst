import { CompanyFinancialsInput } from '../models';
import { computeEstimatesTrackRecord } from './estimates-track-record';

describe('computeEstimatesTrackRecord (§6 — vintages vs actuals)', () => {
  it('computes deviation per fulfilled vintage and the mean bias/haircut (hand-computed)', () => {
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1 },
      annualFinancials: [
        { fiscalYear: 2021, revenue: 90 },
        { fiscalYear: 2022, revenue: 210 },
      ],
      estimateVintages: [
        { targetFiscalYear: 2021, estimateDate: '2020-01-01', revenueEstimate: 100 }, // dev = (90-100)/100 = -0.10
        { targetFiscalYear: 2022, estimateDate: '2021-01-01', revenueEstimate: 200 }, // dev = (210-200)/200 = 0.05
        { targetFiscalYear: 2023, estimateDate: '2022-01-01', revenueEstimate: 300 }, // no actual yet -> not evaluable
      ],
    };

    const result = computeEstimatesTrackRecord(target);

    expect(result.insufficientData).toBe(false);
    expect(result.evaluatedVintages).toHaveLength(2);

    const dev2021 = result.evaluatedVintages.find((v) => v.targetFiscalYear === 2021)!;
    const dev2022 = result.evaluatedVintages.find((v) => v.targetFiscalYear === 2022)!;
    expect(dev2021.deviation).toBeCloseTo(-0.1, 10);
    expect(dev2022.deviation).toBeCloseTo(0.05, 10);

    // mean([-0.10, 0.05]) = -0.025 -> consensus over-estimated on average -> haircut = 0.025
    expect(result.bias).toBeCloseTo(-0.025, 10);
    expect(result.suggestedHaircut).toBeCloseTo(0.025, 10);
  });

  it('marks insufficientData with fewer than 2 evaluable vintages and returns haircut 0 (§6 border)', () => {
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1 },
      annualFinancials: [{ fiscalYear: 2021, revenue: 90 }],
      estimateVintages: [
        { targetFiscalYear: 2021, estimateDate: '2020-01-01', revenueEstimate: 100 },
      ],
    };

    const result = computeEstimatesTrackRecord(target);

    expect(result.insufficientData).toBe(true);
    expect(result.suggestedHaircut).toBe(0);
    expect(result.bias).toBeNull();
  });

  it('marks insufficientData with zero evaluable vintages (no actuals reached yet)', () => {
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1 },
      annualFinancials: [],
      estimateVintages: [
        { targetFiscalYear: 2025, estimateDate: '2023-01-01', revenueEstimate: 100 },
      ],
    };

    const result = computeEstimatesTrackRecord(target);

    expect(result.insufficientData).toBe(true);
    expect(result.evaluatedVintages).toHaveLength(0);
  });

  it('gives zero haircut when the consensus UNDER-estimates on average (positive bias)', () => {
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1 },
      annualFinancials: [
        { fiscalYear: 2021, revenue: 110 },
        { fiscalYear: 2022, revenue: 220 },
      ],
      estimateVintages: [
        { targetFiscalYear: 2021, estimateDate: '2020-01-01', revenueEstimate: 100 }, // dev +0.10
        { targetFiscalYear: 2022, estimateDate: '2021-01-01', revenueEstimate: 200 }, // dev +0.10
      ],
    };

    const result = computeEstimatesTrackRecord(target);

    expect(result.bias).toBeCloseTo(0.1, 10);
    expect(result.suggestedHaircut).toBe(0);
  });

  it('caps the suggested haircut at the configured maximum', () => {
    const target: CompanyFinancialsInput = {
      ticker: 'TARGET',
      marketSnapshot: { price: 1 },
      annualFinancials: [
        { fiscalYear: 2021, revenue: 10 },
        { fiscalYear: 2022, revenue: 10 },
      ],
      estimateVintages: [
        // dev = (10-100)/100 = -0.90 both years -> mean bias -0.90, capped at maxHaircut 0.5
        { targetFiscalYear: 2021, estimateDate: '2020-01-01', revenueEstimate: 100 },
        { targetFiscalYear: 2022, estimateDate: '2021-01-01', revenueEstimate: 100 },
      ],
    };

    const result = computeEstimatesTrackRecord(target);

    expect(result.suggestedHaircut).toBe(0.5);
  });
});
