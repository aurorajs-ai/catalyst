import stockPeers from '../__fixtures__/stock-peers.json';
import { mapFmpPeers } from './fmp-peers.mapper';

describe('mapFmpPeers', () => {
  it('maps each stable-API peer object into a normalized AssetId', () => {
    const result = mapFmpPeers(stockPeers);

    expect(result).toEqual(
      stockPeers.map((peer) => ({
        ticker: peer.symbol,
        cik: undefined,
        isin: undefined,
        exchange: undefined,
      })),
    );
  });

  it('returns an empty array when the source has no peer entries', () => {
    expect(mapFmpPeers([])).toEqual([]);
  });
});
