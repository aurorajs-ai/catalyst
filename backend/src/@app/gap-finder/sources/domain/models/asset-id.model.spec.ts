import { buildAssetId } from './asset-id.model';

describe('buildAssetId', () => {
  it('normalizes the ticker to trimmed uppercase and keeps optional identifiers', () => {
    const assetId = buildAssetId({ ticker: '  aapl  ', cik: '0000320193', isin: 'US0378331005' });

    expect(assetId).toEqual({
      ticker: 'AAPL',
      cik: '0000320193',
      isin: 'US0378331005',
      exchange: undefined,
    });
  });

  it('throws when the ticker is empty after trimming', () => {
    expect(() => buildAssetId({ ticker: '   ' })).toThrow(/ticker/i);
  });
});
