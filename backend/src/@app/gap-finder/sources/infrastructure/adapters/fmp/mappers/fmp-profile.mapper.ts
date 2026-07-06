import { AssetProfile, buildAssetProfile } from '@app/gap-finder/sources/domain';
import { SourceNotFoundError } from '@app/gap-finder/sources/domain/errors';
import { FmpProfileDto } from './fmp-wire.types';

/**
 * FMP's `/v3/profile` does not carry a `fiscalYearEnd` field, so `AssetProfile.fiscalYearEnd`
 * is left `undefined` here (the target field is `nullable: true` on
 * `GapFinderCompanyFieldSchema`) — documented deviation, see adapter README.
 */
export function mapFmpProfile(raw: FmpProfileDto[], requestedTicker: string): AssetProfile {
  const [first] = raw;

  if (!first) {
    throw new SourceNotFoundError('fmp', requestedTicker);
  }

  return buildAssetProfile({
    assetId: { ticker: first.symbol, cik: first.cik, isin: first.isin },
    name: first.companyName,
    sector: first.sector,
    industry: first.industry,
    country: first.country,
    reportingCurrency: first.currency,
    price: first.price,
    marketCap: first.marketCap,
  });
}
