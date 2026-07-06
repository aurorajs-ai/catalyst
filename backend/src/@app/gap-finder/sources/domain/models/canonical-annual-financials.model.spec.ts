import { buildCanonicalAnnualFinancials } from './canonical-annual-financials.model';

describe('buildCanonicalAnnualFinancials', () => {
  const validInput = {
    assetId: { ticker: 'AAPL' },
    fiscalYear: 2023,
    filingDate: '2023-11-03',
    source: 'fmp',
    revenue: 383285000000,
    ebitda: 125820000000,
  };

  it('builds a canonical annual financials row with normalized assetId', () => {
    const result = buildCanonicalAnnualFinancials(validInput);

    expect(result).toMatchObject({
      assetId: { ticker: 'AAPL' },
      fiscalYear: 2023,
      filingDate: '2023-11-03',
      source: 'fmp',
      revenue: 383285000000,
      ebitda: 125820000000,
    });
  });

  it('throws when fiscalYear is not a positive integer', () => {
    expect(() => buildCanonicalAnnualFinancials({ ...validInput, fiscalYear: 0 })).toThrow(
      /fiscalYear/i,
    );
    expect(() => buildCanonicalAnnualFinancials({ ...validInput, fiscalYear: 2023.5 })).toThrow(
      /fiscalYear/i,
    );
  });

  it('throws when filingDate is not an ISO date (yyyy-MM-dd)', () => {
    expect(() =>
      buildCanonicalAnnualFinancials({ ...validInput, filingDate: '11/03/2023' }),
    ).toThrow(/filingDate/i);
  });

  it('throws when source is empty', () => {
    expect(() => buildCanonicalAnnualFinancials({ ...validInput, source: '  ' })).toThrow(
      /source/i,
    );
  });
});
