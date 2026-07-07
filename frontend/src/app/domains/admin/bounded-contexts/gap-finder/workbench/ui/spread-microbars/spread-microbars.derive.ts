/**
 * Pure derivation: Spread Q5-Q1 per subperiod (spec `backtesting-view`, "Spread Q5-Q1 microbars
 * per subperiod"). NOT persisted by the backend — `subperiodStability[].bucketMeans` only carries
 * bucket means per subperiod; the spread itself is derived here, mirroring the backend's
 * `computeTopBottomSpread` exactly (HIGHLY_UNDERVALUED mean minus HIGHLY_OVERVALUED mean) but
 * scoped to each subperiod instead of the whole horizon.
 */
import { VERDICT, type SubperiodBucketMeans } from '../../data-access/backtesting.types';

export interface SubperiodSpread {
  subperiod: SubperiodBucketMeans['subperiod'];
  /** Percentage points; `null` when either the top or bottom bucket has no data — never a computed 0. */
  spreadPp: number | null;
}

export function deriveSubperiodSpread(
  subperiodStability: SubperiodBucketMeans[],
): SubperiodSpread[] {
  return subperiodStability.map(({ subperiod, bucketMeans }) => {
    const top = bucketMeans.find((b) => b.verdict === VERDICT.HIGHLY_UNDERVALUED)?.mean ?? null;
    const bottom = bucketMeans.find((b) => b.verdict === VERDICT.HIGHLY_OVERVALUED)?.mean ?? null;
    const spreadPp = top === null || bottom === null ? null : top - bottom;
    return { subperiod, spreadPp };
  });
}
