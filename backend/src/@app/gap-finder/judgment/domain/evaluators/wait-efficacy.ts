import { WatchlistItemStatus } from '../judgment.types';

export interface WaitEfficacyResult {
  /** CONVERTED — the wait ended in an ENTER. */
  reachedExecuted: number;
  /** ALERTED — the price range fired but the analyst has not converted (yet). */
  reachedNotExecuted: number;
  /** WAITING or ARCHIVED — never observed to have fired an alert. */
  notReached: number;
}

interface WaitEfficacyInput {
  status: WatchlistItemStatus;
}

/**
 * Eficacia de esperas (design D3/D5), derived from the watchlist-item lifecycle rather than a
 * persisted `rangeReached` sample (v1 does not persist it — a single point-in-time sample cannot
 * honestly prove the price touched the range at some point in the window). `watchlist-item` has
 * no transition-history log, only its CURRENT `status` — so an ARCHIVED item is classified as
 * `notReached`: attributing it to a prior ALERTED state without evidence would be exactly the
 * kind of fabrication this whole feature exists to avoid. CONVERTED is read literally as
 * `reachedExecuted` even though `RecordEnterHandler` can also convert a WAITING item directly
 * (a TIMING wait matured by analyst judgment, no price alert involved) — this is the design's own
 * simplification (D5), not re-derived here.
 */
export function computeWaitEfficacy(items: WaitEfficacyInput[]): WaitEfficacyResult {
  const result: WaitEfficacyResult = { reachedExecuted: 0, reachedNotExecuted: 0, notReached: 0 };

  for (const item of items) {
    if (item.status === 'CONVERTED') {
      result.reachedExecuted += 1;
    } else if (item.status === 'ALERTED') {
      result.reachedNotExecuted += 1;
    } else {
      result.notReached += 1;
    }
  }

  return result;
}
