import { AssetId } from '@app/gap-finder/sources/domain';
import { SourceAdapter } from './source-adapter.port';

export interface PeersProvider extends SourceAdapter {
  getPeers(assetId: AssetId): Promise<AssetId[]>;
}

export const GAP_FINDER_PEERS_PROVIDER = Symbol('GAP_FINDER_PEERS_PROVIDER');
