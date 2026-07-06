import { createHash } from 'crypto';

/**
 * Composition fingerprint of a peer group (spec "Peer group hash as composition fingerprint",
 * D6): sha1 hex of the active peer tickers, uppercased, sorted, comma-joined. Two studies (or
 * two `market_share` rows) are comparable ONLY when their hash matches — the hash is what makes
 * "same composition" checkable without serializing the full peer list on every row.
 *
 * @rule BR-GAPFINDER (gap-finder/market-share, declared in add-gap-finder-engine proposal):
 * la cuota de mercado solo es comparable dentro del mismo peerGroupHash.
 */
export function gapFinderComputePeerGroupHash(peerTickers: string[]): string {
  const normalized = peerTickers.map((ticker) => ticker.trim().toUpperCase()).sort();

  return createHash('sha1').update(normalized.join(',')).digest('hex');
}
