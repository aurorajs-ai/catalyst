import { roundToScale } from './round-to-scale';
import { toFiniteNumber } from './to-finite-number';

/**
 * Real return of the asset from `priceAtDecision` to the horizon's live price (design D1),
 * rounded to `decision-review.aurora.yaml`'s scale (`assetReturnPct` decimal[8,4]). Both prices
 * are normalized with `toFiniteNumber` first (Drizzle `numeric` arrives as a STRING) — a missing
 * or non-numeric price degrades to `null` (sin-dato), never a fabricated 0. `priceAtDecision === 0`
 * is guarded explicitly: dividing by it would produce `Infinity`, not an honest sin-dato.
 */
export function computeAssetReturnPct(
  priceAtDecision: unknown,
  priceAtHorizon: unknown,
): number | null {
  const decisionPrice = toFiniteNumber(priceAtDecision);
  const horizonPrice = toFiniteNumber(priceAtHorizon);

  if (decisionPrice === null || horizonPrice === null || decisionPrice === 0) {
    return null;
  }

  return roundToScale((horizonPrice / decisionPrice - 1) * 100, 4);
}
