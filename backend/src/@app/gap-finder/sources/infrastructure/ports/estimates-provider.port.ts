import { AssetId, CanonicalEstimateVintage } from '@app/gap-finder/sources/domain';
import { SourceAdapter } from './source-adapter.port';

export interface EstimatesProvider extends SourceAdapter {
  getEstimates(assetId: AssetId): Promise<CanonicalEstimateVintage[]>;
}

export const GAP_FINDER_ESTIMATES_PROVIDER = Symbol('GAP_FINDER_ESTIMATES_PROVIDER');
