import { buildCanonicalEstimateVintage } from './canonical-estimate-vintage.model';

describe('buildCanonicalEstimateVintage', () => {
  const validInput = {
    assetId: { ticker: 'AAPL' },
    targetFiscalYear: 2024,
    estimateDate: '2026-07-05',
    source: 'fmp',
    revenueEstimate: 400000000000,
  };

  it('builds a canonical estimate vintage with normalized assetId', () => {
    const result = buildCanonicalEstimateVintage(validInput);

    expect(result).toMatchObject({
      assetId: { ticker: 'AAPL' },
      targetFiscalYear: 2024,
      estimateDate: '2026-07-05',
      source: 'fmp',
      revenueEstimate: 400000000000,
    });
  });

  it('throws when targetFiscalYear is not a positive integer', () => {
    expect(() => buildCanonicalEstimateVintage({ ...validInput, targetFiscalYear: -1 })).toThrow(
      /targetFiscalYear/i,
    );
  });

  it('throws when estimateDate is not an ISO date (yyyy-MM-dd)', () => {
    expect(() =>
      buildCanonicalEstimateVintage({ ...validInput, estimateDate: '07/05/2026' }),
    ).toThrow(/estimateDate/i);
  });

  it('throws when source is empty', () => {
    expect(() => buildCanonicalEstimateVintage({ ...validInput, source: '' })).toThrow(/source/i);
  });
});
