import { ENGINE_PARAMETERS, ENGINE_VERSION } from './engine-parameters';

describe('engine-parameters', () => {
  it('exports a semver-shaped ENGINE_VERSION', () => {
    expect(ENGINE_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    expect(ENGINE_PARAMETERS.version).toBe(ENGINE_VERSION);
  });

  it('the four multiple weights sum to exactly 1', () => {
    const { evEbitda, peFwd, pFcf, evSales } = ENGINE_PARAMETERS.multipleWeights;
    expect(evEbitda + peFwd + pFcf + evSales).toBeCloseTo(1, 10);
  });

  it('matches the PRD suggested weights (§4 step 4)', () => {
    expect(ENGINE_PARAMETERS.multipleWeights).toEqual({
      evEbitda: 0.35,
      peFwd: 0.3,
      pFcf: 0.25,
      evSales: 0.1,
    });
  });

  it('verdict thresholds match §4 step 5 boundaries (±10% / ±30%)', () => {
    expect(ENGINE_PARAMETERS.verdictThresholds).toEqual({ low: 0.1, high: 0.3 });
  });

  it('debt penalty rule triggers at peer median + 1x (§4 step 3)', () => {
    expect(ENGINE_PARAMETERS.debtPenalty.thresholdOverPeerMedian).toBe(1);
    expect(ENGINE_PARAMETERS.debtPenalty.penaltyPerTurn).toBeGreaterThan(0);
    expect(ENGINE_PARAMETERS.debtPenalty.maxPenalty).toBeGreaterThan(0);
  });

  it('requires at least 2 computable multiples before a verdict is rated (§4 border)', () => {
    expect(ENGINE_PARAMETERS.minComputableMultiples).toBe(2);
  });

  it('flags a weak peer group under 3 valid peers per multiple', () => {
    expect(ENGINE_PARAMETERS.peerGroupWeakMinPeers).toBe(3);
  });

  it('declares the 10/5/3-year CAGR windows (§4 border) in descending order', () => {
    expect(ENGINE_PARAMETERS.cagrWindows).toEqual([10, 5, 3]);
  });

  it('declares DCF constants with a tolerance-bound bisection', () => {
    expect(ENGINE_PARAMETERS.dcf.years).toBe(10);
    expect(ENGINE_PARAMETERS.dcf.wacc).toBeGreaterThan(0);
    expect(ENGINE_PARAMETERS.dcf.wacc).toBeLessThan(1);
    expect(ENGINE_PARAMETERS.dcf.terminalGrowth).toBeLessThan(ENGINE_PARAMETERS.dcf.wacc);
    expect(ENGINE_PARAMETERS.dcf.bisection.tolerance).toBeGreaterThan(0);
    expect(ENGINE_PARAMETERS.dcf.bisection.maxIterations).toBeGreaterThan(0);
  });

  it('declares the track record minimum evaluable vintages (§6 border)', () => {
    expect(ENGINE_PARAMETERS.trackRecord.minEvaluableVintages).toBe(2);
  });

  it('declares the 5-year lookback for market share and relative debt series (§7)', () => {
    expect(ENGINE_PARAMETERS.marketShare.lookbackYears).toBe(5);
  });

  it('declares rounding scales matching the study schema decimal families (D4)', () => {
    expect(ENGINE_PARAMETERS.rounding.scoresAndMultiples).toEqual([10, 4]);
    expect(ENGINE_PARAMETERS.rounding.prices).toEqual([12, 4]);
    expect(ENGINE_PARAMETERS.rounding.percentages).toEqual([8, 4]);
  });

  it('is a frozen object — parameters cannot mutate at runtime (D3)', () => {
    expect(Object.isFrozen(ENGINE_PARAMETERS)).toBe(true);
  });
});
