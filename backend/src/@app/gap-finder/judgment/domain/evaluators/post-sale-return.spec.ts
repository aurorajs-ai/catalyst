import { computePostSaleReturn } from './post-sale-return';

describe('computePostSaleReturn', () => {
  it('returns n:0 and null mean when there are no matured post-sale reviews', () => {
    expect(computePostSaleReturn([])).toEqual({ meanDeltaPct: null, n: 0 });
  });

  it('computes the mean delta (what you would have made minus what you captured)', () => {
    // sold at +10%, shadow says the asset went on to +30% -> sold too early, delta +20
    const result = computePostSaleReturn([{ realizedPnlPct: 10, assetReturnPctAfterSale: 30 }]);
    expect(result.n).toBe(1);
    expect(result.meanDeltaPct).toBe(20);
  });

  it('a negative delta means the sale outperformed the shadow (sold at the right time or better)', () => {
    const result = computePostSaleReturn([{ realizedPnlPct: 25, assetReturnPctAfterSale: 5 }]);
    expect(result.meanDeltaPct).toBe(-20);
  });

  it('excludes positions without a matured post-sale review (sin-dato, not fabricated)', () => {
    const result = computePostSaleReturn([
      { realizedPnlPct: 10, assetReturnPctAfterSale: null },
      { realizedPnlPct: 20, assetReturnPctAfterSale: 40 },
    ]);
    expect(result.n).toBe(1);
    expect(result.meanDeltaPct).toBe(20);
  });
});
