import { roundToScale } from './round-to-scale';

export interface PostSaleReturnResult {
  /** Mean of (shadow return at horizon − realized return). Positive = sold too early. */
  meanDeltaPct: number | null;
  n: number;
}

interface PostSaleReturnInput {
  realizedPnlPct: number | null;
  /** Matured `decision-review.assetReturnPct` measured AFTER the position's `closedAt`. */
  assetReturnPctAfterSale: number | null;
}

/**
 * Retorno post-venta (design D5, FR-25): "¿vendiste pronto?" — compares what the analyst
 * captured (`realizedPnlPct`) against what the shadow says the asset went on to do
 * (`assetReturnPctAfterSale`, a `decision-review` row computed after the sale). Entries without a
 * matured post-sale review are excluded (sin-dato), never defaulted to 0.
 */
export function computePostSaleReturn(entries: PostSaleReturnInput[]): PostSaleReturnResult {
  const matured = entries.filter(
    (e) => e.realizedPnlPct !== null && e.assetReturnPctAfterSale !== null,
  );
  const n = matured.length;

  if (n === 0) {
    return { meanDeltaPct: null, n: 0 };
  }

  const meanDeltaPct = roundToScale(
    matured.reduce((sum, e) => sum + (e.assetReturnPctAfterSale - e.realizedPnlPct), 0) / n,
    4,
  );

  return { meanDeltaPct, n };
}
