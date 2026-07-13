import { evaluatePriceRange } from './price-range.evaluator';

describe('evaluatePriceRange', () => {
  it('reports inRange:true when the live price falls inside [low, high]', () => {
    const result = evaluatePriceRange(60, 70, 65);

    expect(result?.inRange).toBe(true);
  });

  it('reports inRange:false with a positive distance when the live price is BELOW the range', () => {
    const result = evaluatePriceRange(60, 70, 50);

    expect(result?.inRange).toBe(false);
    // nearest edge is 60; distance = |50-60|/50 * 100 = 20
    expect(result?.distancePct).toBeCloseTo(20, 5);
  });

  it('reports inRange:false with a positive distance when the live price is ABOVE the range', () => {
    const result = evaluatePriceRange(60, 70, 84);

    expect(result?.inRange).toBe(false);
    // nearest edge is 70; distance = |84-70|/84 * 100 = 16.666...
    expect(result?.distancePct).toBeCloseTo(16.6667, 3);
  });

  it('returns null when there is no range (TIMING wait) — never fabricates a band', () => {
    expect(evaluatePriceRange(undefined, undefined, 65)).toBeNull();
    expect(evaluatePriceRange(null, null, 65)).toBeNull();
  });

  it('returns null when only one edge of the range is present', () => {
    expect(evaluatePriceRange(60, undefined, 65)).toBeNull();
    expect(evaluatePriceRange(undefined, 70, 65)).toBeNull();
  });

  it('returns null when the live price is unavailable', () => {
    expect(evaluatePriceRange(60, 70, null)).toBeNull();
  });
});
