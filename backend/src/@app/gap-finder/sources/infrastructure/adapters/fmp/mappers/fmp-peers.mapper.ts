import { AssetId, buildAssetId } from '@app/gap-finder/sources/domain';
import { FmpStockPeersDto } from './fmp-wire.types';

/** Stable API returns one object per peer — flatten `symbol` into a normalized AssetId. */
export function mapFmpPeers(raw: FmpStockPeersDto[]): AssetId[] {
  return raw.map((peer) => buildAssetId({ ticker: peer.symbol }));
}
