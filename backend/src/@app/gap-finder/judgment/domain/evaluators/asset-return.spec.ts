import { computeAssetReturnPct } from './asset-return';

describe('computeAssetReturnPct', () => {
  it('computes a positive return, rounded to scale 4', () => {
    expect(computeAssetReturnPct(40, 50)).toBe(25);
  });

  it('computes a negative return', () => {
    expect(computeAssetReturnPct(50, 40)).toBe(-20);
  });

  it('rounds a non-terminating division to 4 decimals instead of throwing', () => {
    // 100/3 style repeating decimal: (110/3 - 1) * 100
    expect(computeAssetReturnPct(3, 3.6667)).toBeCloseTo(22.2233, 4);
  });

  it('normalizes Drizzle numeric-strings on both sides', () => {
    expect(computeAssetReturnPct('40.0000', '50.0000')).toBe(25);
  });

  it('degrades to null (never a fabricated 0) when priceAtDecision is an empty string', () => {
    expect(computeAssetReturnPct('', 50)).toBeNull();
  });

  it('degrades to null when priceAtHorizon is null', () => {
    expect(computeAssetReturnPct(40, null)).toBeNull();
  });

  it('degrades to null when priceAtDecision is zero (division guard, not Infinity)', () => {
    expect(computeAssetReturnPct(0, 50)).toBeNull();
  });

  it('degrades to null on a non-numeric string', () => {
    expect(computeAssetReturnPct('not-a-number', 50)).toBeNull();
  });
});
