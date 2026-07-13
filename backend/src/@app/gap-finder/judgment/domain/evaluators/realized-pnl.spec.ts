import { computeRealizedPnl } from './realized-pnl';

describe('computeRealizedPnl', () => {
  it('computes realized P/L and percentage for a gain, rounded to schema scale [18,2]/[8,4]', () => {
    const result = computeRealizedPnl(40, 50, 100);

    expect(result).toEqual({ realizedPnl: 1000, realizedPnlPct: 25 });
  });

  it('computes a NEGATIVE realized P/L for a loss', () => {
    const result = computeRealizedPnl(40, 30, 100);

    expect(result.realizedPnl).toBeCloseTo(-1000, 5);
    expect(result.realizedPnlPct).toBeCloseTo(-25, 5);
  });

  it('rounds realizedPnl to 2 decimals — a float division that would otherwise overflow FieldSchema precision', () => {
    // 100/3 = 33.333333... — the classic decimal-handler gotcha (project memory): must round
    // BEFORE persisting or the FieldSchema decimal handler rejects it as "exceeds precision".
    const result = computeRealizedPnl(1, 1 + 1 / 3, 3);

    expect(Number.isFinite(result.realizedPnl)).toBe(true);
    expect(result.realizedPnl.toString()).toMatch(/^\d+(\.\d{1,2})?$/);
  });

  it('rounds realizedPnlPct to 4 decimals', () => {
    const result = computeRealizedPnl(3, 10, 1);

    // (10/3 - 1) * 100 = 233.3333...
    expect(result.realizedPnlPct.toString()).toMatch(/^-?\d+(\.\d{1,4})?$/);
    expect(result.realizedPnlPct).toBeCloseTo(233.3333, 4);
  });
});
