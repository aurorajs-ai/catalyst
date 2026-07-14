import { computePositionsPnl } from './positions-pnl';

describe('computePositionsPnl', () => {
  it('returns n:0 and null means when there are no closed positions', () => {
    const result = computePositionsPnl([]);
    expect(result.overall).toEqual({
      meanRealizedPnlPct: null,
      n: 0,
      alphaVsSectorPct: null,
      alphaVsMarketPct: null,
    });
    expect(result.byExitReason.every((b) => b.n === 0 && b.meanRealizedPnlPct === null)).toBe(true);
  });

  it('computes the overall mean realizedPnlPct across all closed positions', () => {
    const result = computePositionsPnl([
      { exitReason: 'THESIS_FULFILLED', realizedPnl: 1000, realizedPnlPct: 25 },
      { exitReason: 'STOP', realizedPnl: -200, realizedPnlPct: -5 },
    ]);
    expect(result.overall.n).toBe(2);
    expect(result.overall.meanRealizedPnlPct).toBe(10);
  });

  it('breaks down by ALL 6 exitReason buckets, even ones with n:0', () => {
    const result = computePositionsPnl([
      { exitReason: 'MISTAKE_ADMITTED', realizedPnl: -500, realizedPnlPct: -12.5 },
    ]);
    expect(result.byExitReason.map((b) => b.exitReason)).toEqual([
      'THESIS_FULFILLED',
      'KILL_CRITERION',
      'STOP',
      'BETTER_OPPORTUNITY',
      'MISTAKE_ADMITTED',
      'LIQUIDITY_NEED',
    ]);
    const mistake = result.byExitReason.find((b) => b.exitReason === 'MISTAKE_ADMITTED');
    expect(mistake.n).toBe(1);
    expect(mistake.meanRealizedPnlPct).toBe(-12.5);
    expect(result.byExitReason.find((b) => b.exitReason === 'STOP').n).toBe(0);
  });

  it('alphaVsSectorPct/alphaVsMarketPct are ALWAYS null — no TR-index source exists (design D3/D5)', () => {
    const result = computePositionsPnl([
      { exitReason: 'THESIS_FULFILLED', realizedPnl: 100, realizedPnlPct: 10 },
    ]);
    expect(result.overall.alphaVsSectorPct).toBeNull();
    expect(result.overall.alphaVsMarketPct).toBeNull();
  });

  it('normalizes Drizzle numeric-strings for realizedPnlPct', () => {
    const result = computePositionsPnl([
      { exitReason: 'STOP', realizedPnl: '100.0000', realizedPnlPct: '10.0000' },
    ]);
    expect(result.overall.meanRealizedPnlPct).toBe(10);
  });
});
