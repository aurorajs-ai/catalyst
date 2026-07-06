import { AssetId, BuildAssetIdInput, buildAssetId } from './asset-id.model';

/**
 * Canonical company profile (PRD §4.3, G1 identity enrichment). Feeds `IdentityResolver`
 * when a company does not exist yet: `cik`/`isin`/`fiscalYearEnd`/`reportingCurrency` seed
 * the new `company` row.
 */
export interface AssetProfile {
  assetId: AssetId;
  name?: string;
  sector?: string;
  industry?: string;
  country?: string;
  fiscalYearEnd?: string;
  reportingCurrency?: string;
  /** Live quote at fetch time — the engine's LIVE market snapshot source (add-gap-finder-engine D2). */
  price?: number;
  marketCap?: number;
}

export interface BuildAssetProfileInput extends Omit<AssetProfile, 'assetId'> {
  assetId: BuildAssetIdInput;
}

export function buildAssetProfile(input: BuildAssetProfileInput): AssetProfile {
  return {
    ...input,
    assetId: buildAssetId(input.assetId),
    reportingCurrency: input.reportingCurrency?.trim().toUpperCase() || undefined,
  };
}
