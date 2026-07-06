import { SourceNotFoundError } from '../../../../domain/errors';
import profile from '../__fixtures__/profile.json';
import { mapFmpProfile } from './fmp-profile.mapper';

describe('mapFmpProfile', () => {
  it('builds an AssetProfile from the profile fixture, with cik/isin and reportingCurrency', () => {
    const result = mapFmpProfile(profile, 'AAPL');

    expect(result.assetId).toMatchObject({
      ticker: 'AAPL',
      cik: profile[0].cik,
      isin: profile[0].isin,
    });
    expect(result.name).toBe(profile[0].companyName);
    expect(result.sector).toBe(profile[0].sector);
    expect(result.industry).toBe(profile[0].industry);
    expect(result.country).toBe(profile[0].country);
    expect(result.reportingCurrency).toBe(profile[0].currency);
  });

  it('maps price and marketCap for the engine market snapshot (add-gap-finder-engine, block 6)', () => {
    const result = mapFmpProfile(profile, 'AAPL');

    expect(result.price).toBe(profile[0].price);
    expect(result.marketCap).toBe(profile[0].marketCap);
  });

  it('leaves fiscalYearEnd undefined — FMP /v3/profile does not carry that field (documented in README)', () => {
    const result = mapFmpProfile(profile, 'AAPL');
    expect(result.fiscalYearEnd).toBeUndefined();
  });

  it('throws SourceNotFoundError when the source returns no profile for the ticker', () => {
    expect(() => mapFmpProfile([], 'UNKNOWNTICKER')).toThrow(SourceNotFoundError);
  });
});
