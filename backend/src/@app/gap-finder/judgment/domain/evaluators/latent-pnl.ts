import { LatentPnlResult } from '../judgment.types';
import { roundToScale } from './round-to-scale';

/**
 * Pure evaluator (design D3) — latent (unrealized) P/L of an OPEN position against the live
 * quote. NOT persisted (display-only in the surveillance snapshot) — no FieldSchema precision
 * constraint applies — but rounded to the SAME display scale as `computeRealizedPnl` (2/4
 * decimals) to avoid raw floating-point artifacts (e.g. `10.000000000000009`) leaking into the
 * view. Returns `null` when the live quote is unavailable — never fabricates a P/L.
 */
export function computeLatentPnl(
  entryPrice: number,
  quantity: number,
  livePrice: number | null,
): LatentPnlResult | null {
  if (livePrice == null) {
    return null;
  }

  return {
    latentPnl: roundToScale((livePrice - entryPrice) * quantity, 2),
    latentPnlPct: roundToScale((livePrice / entryPrice - 1) * 100, 4),
  };
}
