import { PriceRangeEvaluation } from '../judgment.types';

/**
 * Pure evaluator (design D3) — evaluates a decision's interest-price range (WAIT/VALUATION)
 * against the live quote. Returns `null` (sin-dato — never a fabricated band) when the decision
 * has no range at all (WAIT/TIMING) or when only one edge is present, or when the live quote is
 * unavailable.
 */
export function evaluatePriceRange(
  interestPriceLow: number | null | undefined,
  interestPriceHigh: number | null | undefined,
  livePrice: number | null,
): PriceRangeEvaluation | null {
  if (interestPriceLow == null || interestPriceHigh == null || livePrice == null) {
    return null;
  }

  const inRange = livePrice >= interestPriceLow && livePrice <= interestPriceHigh;
  const nearestEdgeDistance = Math.min(
    Math.abs(livePrice - interestPriceLow),
    Math.abs(livePrice - interestPriceHigh),
  );
  const distancePct = livePrice === 0 ? 0 : (nearestEdgeDistance / livePrice) * 100;

  return { inRange, distancePct };
}
