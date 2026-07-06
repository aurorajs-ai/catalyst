import { AssetId, AssetProfile } from '@app/gap-finder/sources/domain';
import { SourceAdapter } from './source-adapter.port';

export interface ProfileProvider extends SourceAdapter {
  getProfile(assetId: AssetId): Promise<AssetProfile>;
}

export const GAP_FINDER_PROFILE_PROVIDER = Symbol('GAP_FINDER_PROFILE_PROVIDER');
