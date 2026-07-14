import { DiscardCategory } from '../judgment.types';
import { roundToScale } from './round-to-scale';

const DISCARD_CATEGORIES: DiscardCategory[] = [
  'DEBT',
  'MOAT',
  'VALUATION',
  'COMPLEXITY',
  'SECTOR',
  'OTHER',
];

export interface OmissionCostBucket {
  discardCategory: DiscardCategory;
  /** Mean `assetReturnPct` at the 12m horizon. Positive = the discard cost you money. */
  meanReturnPct: number | null;
  n: number;
}

interface OmissionCostInput {
  discardCategory: DiscardCategory;
  /** `decision-review.assetReturnPct` for `horizonMonths: 12`, `null` if not matured yet. */
  assetReturnPct12m: number | null;
}

/**
 * Coste de omisión por categoría (design D5): buckets ALL 6 `discardCategory` enum values —
 * always, even with zero data — so a category never simply disappears from the response. A
 * category with no matured 12m review stays `n: 0` / `meanReturnPct: null` (sin-dato), never a
 * fabricated 0.
 */
export function computeOmissionCostByCategory(discards: OmissionCostInput[]): OmissionCostBucket[] {
  return DISCARD_CATEGORIES.map((discardCategory) => {
    const matured = discards.filter(
      (d) => d.discardCategory === discardCategory && d.assetReturnPct12m !== null,
    );
    const n = matured.length;
    const meanReturnPct =
      n === 0
        ? null
        : roundToScale(matured.reduce((sum, d) => sum + d.assetReturnPct12m, 0) / n, 4);

    return { discardCategory, meanReturnPct, n };
  });
}
