import { RealizedPnlResult } from '../judgment.types';
import { roundToScale } from './round-to-scale';

/**
 * Pure evaluator (design D3) — realized P/L of a CLOSED position (entry → exit), rounded to the
 * `position.aurora.yaml` schema scale BEFORE persisting: `realizedPnl` decimal[18,2],
 * `realizedPnlPct` decimal[8,4]. Rounding here (not at the call site) keeps `ClosePositionHandler`
 * from ever passing an unrounded float to the generated update handler's `@ApplySchema`.
 */
export function computeRealizedPnl(
  entryPrice: number,
  exitPrice: number,
  quantity: number,
): RealizedPnlResult {
  const realizedPnl = (exitPrice - entryPrice) * quantity;
  const realizedPnlPct = (exitPrice / entryPrice - 1) * 100;

  return {
    realizedPnl: roundToScale(realizedPnl, 2),
    realizedPnlPct: roundToScale(realizedPnlPct, 4),
  };
}
