import { buildAssetProfile } from './asset-profile.model';

describe('buildAssetProfile', () => {
  it('builds an asset profile with normalized assetId and uppercased reportingCurrency', () => {
    const result = buildAssetProfile({
      assetId: { ticker: 'aapl', cik: '0000320193', isin: 'US0378331005' },
      name: 'Apple Inc.',
      sector: 'Technology',
      reportingCurrency: 'usd',
    });

    expect(result).toMatchObject({
      assetId: { ticker: 'AAPL', cik: '0000320193', isin: 'US0378331005' },
      name: 'Apple Inc.',
      sector: 'Technology',
      reportingCurrency: 'USD',
    });
  });

  it('leaves optional descriptive fields undefined when the source omits them', () => {
    const result = buildAssetProfile({ assetId: { ticker: 'AAPL' } });

    expect(result.fiscalYearEnd).toBeUndefined();
    expect(result.reportingCurrency).toBeUndefined();
  });

  it('throws when the ticker is empty', () => {
    expect(() => buildAssetProfile({ assetId: { ticker: '' } })).toThrow(/ticker/i);
  });
});
