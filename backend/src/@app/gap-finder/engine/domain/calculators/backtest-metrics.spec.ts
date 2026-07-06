import { VERDICT } from '../models';
import { BacktestMetricsRow, computeBacktestMetrics } from './backtest-metrics';

/**
 * Golden set (design D6, hand-built): 10 rows, exactly 2 per verdict bucket, `compositeScore`
 * strictly increasing 1..10 in bucket order, and `fwdReturn` per row chosen so EVERY per-bucket
 * mean AND every quintile mean is a clean, hand-computable number:
 *
 *   HIGHLY_OVERVALUED   (score 1,2):  -0.30, -0.10 -> mean -0.20
 *   OVERVALUED          (score 3,4):  -0.08,  0.00 -> mean -0.04
 *   FAIRLY_VALUED       (score 5,6):   0.02,  0.06 -> mean  0.04
 *   UNDERVALUED         (score 7,8):   0.10,  0.14 -> mean  0.12
 *   HIGHLY_UNDERVALUED  (score 9,10):  0.20,  0.30 -> mean  0.25
 *
 * Because compositeScore is already sorted ascending in row-insertion order, and n=10, the
 * quintile split (index*5/10 = index/2) lands on the SAME pairs as the bucket split — so
 * quintile means equal bucket means here, by construction (a deliberate golden-design choice,
 * not a coincidence the calculator relies on). Means use `expect.closeTo` throughout: the
 * calculator returns raw floating-point averages (no rounding — that happens at the persistence
 * boundary, same convention as the engine's other calculators), so e.g. (0.10+0.14)/2 is
 * 0.12000000000000001 in IEEE-754, not exactly 0.12.
 */
function buildMonotonicGolden(): BacktestMetricsRow[] {
  return [
    { asOf: '2016-03-31', verdict: VERDICT.HIGHLY_OVERVALUED, compositeScore: 1, fwdReturn: -0.3 },
    { asOf: '2016-06-30', verdict: VERDICT.HIGHLY_OVERVALUED, compositeScore: 2, fwdReturn: -0.1 },
    { asOf: '2016-09-30', verdict: VERDICT.OVERVALUED, compositeScore: 3, fwdReturn: -0.08 },
    { asOf: '2016-12-31', verdict: VERDICT.OVERVALUED, compositeScore: 4, fwdReturn: 0.0 },
    { asOf: '2017-03-31', verdict: VERDICT.FAIRLY_VALUED, compositeScore: 5, fwdReturn: 0.02 },
    { asOf: '2017-06-30', verdict: VERDICT.FAIRLY_VALUED, compositeScore: 6, fwdReturn: 0.06 },
    { asOf: '2017-09-30', verdict: VERDICT.UNDERVALUED, compositeScore: 7, fwdReturn: 0.1 },
    { asOf: '2017-12-31', verdict: VERDICT.UNDERVALUED, compositeScore: 8, fwdReturn: 0.14 },
    { asOf: '2018-03-31', verdict: VERDICT.HIGHLY_UNDERVALUED, compositeScore: 9, fwdReturn: 0.2 },
    { asOf: '2018-06-30', verdict: VERDICT.HIGHLY_UNDERVALUED, compositeScore: 10, fwdReturn: 0.3 },
  ];
}

describe('computeBacktestMetrics (design D6 — pure, golden-testable, no DI)', () => {
  describe('monotonic golden — 5 verdict buckets order their mean fwdReturn', () => {
    const report = computeBacktestMetrics(buildMonotonicGolden());

    it('returns the mean fwdReturn per verdict bucket exactly as hand-computed', () => {
      expect(report.bucketMeans).toEqual([
        { verdict: VERDICT.HIGHLY_OVERVALUED, mean: expect.closeTo(-0.2, 10), n: 2 },
        { verdict: VERDICT.OVERVALUED, mean: expect.closeTo(-0.04, 10), n: 2 },
        { verdict: VERDICT.FAIRLY_VALUED, mean: expect.closeTo(0.04, 10), n: 2 },
        { verdict: VERDICT.UNDERVALUED, mean: expect.closeTo(0.12, 10), n: 2 },
        { verdict: VERDICT.HIGHLY_UNDERVALUED, mean: expect.closeTo(0.25, 10), n: 2 },
      ]);
    });

    it('reports isMonotonic true when the 5 buckets order ascending HIGHLY_OVERVALUED -> HIGHLY_UNDERVALUED', () => {
      expect(report.isMonotonic).toBe(true);
    });

    it('returns the compositeScore quintile means exactly as hand-computed', () => {
      expect(report.quintileMeans).toEqual([
        { quintile: 1, mean: expect.closeTo(-0.2, 10), n: 2 },
        { quintile: 2, mean: expect.closeTo(-0.04, 10), n: 2 },
        { quintile: 3, mean: expect.closeTo(0.04, 10), n: 2 },
        { quintile: 4, mean: expect.closeTo(0.12, 10), n: 2 },
        { quintile: 5, mean: expect.closeTo(0.25, 10), n: 2 },
      ]);
    });

    it('returns the top-bottom spread as HIGHLY_UNDERVALUED mean minus HIGHLY_OVERVALUED mean', () => {
      // Hand-computed: 0.25 - (-0.20) = 0.45.
      expect(report.topBottomSpread).toBeCloseTo(0.45, 10);
    });

    it('reports coverage as the number of rows the calculator received', () => {
      expect(report.coverage).toBe(10);
    });

    it('splits the period into two subperiods and reports monotonicity holding in BOTH halves', () => {
      // First half (asOf 2016-03-31..2017-03-31, 5 rows): HIGHLY_OVERVALUED x2, OVERVALUED x2,
      // FAIRLY_VALUED x1. Hand-computed means: -0.20, -0.04, 0.02 (UNDERVALUED/HIGHLY_UNDERVALUED
      // have no rows -> null). Non-null sequence -0.20 <= -0.04 <= 0.02 -> monotonic.
      expect(report.subperiodStability[0]).toEqual({
        subperiod: 'first',
        bucketMeans: [
          { verdict: VERDICT.HIGHLY_OVERVALUED, mean: expect.closeTo(-0.2, 10), n: 2 },
          { verdict: VERDICT.OVERVALUED, mean: expect.closeTo(-0.04, 10), n: 2 },
          { verdict: VERDICT.FAIRLY_VALUED, mean: expect.closeTo(0.02, 10), n: 1 },
          { verdict: VERDICT.UNDERVALUED, mean: null, n: 0 },
          { verdict: VERDICT.HIGHLY_UNDERVALUED, mean: null, n: 0 },
        ],
        isMonotonic: true,
      });

      // Second half (asOf 2017-06-30..2018-06-30, 5 rows): FAIRLY_VALUED x1, UNDERVALUED x2,
      // HIGHLY_UNDERVALUED x2. Hand-computed means: 0.06, 0.12, 0.25 -> monotonic.
      expect(report.subperiodStability[1]).toEqual({
        subperiod: 'second',
        bucketMeans: [
          { verdict: VERDICT.HIGHLY_OVERVALUED, mean: null, n: 0 },
          { verdict: VERDICT.OVERVALUED, mean: null, n: 0 },
          { verdict: VERDICT.FAIRLY_VALUED, mean: expect.closeTo(0.06, 10), n: 1 },
          { verdict: VERDICT.UNDERVALUED, mean: expect.closeTo(0.12, 10), n: 2 },
          { verdict: VERDICT.HIGHLY_UNDERVALUED, mean: expect.closeTo(0.25, 10), n: 2 },
        ],
        isMonotonic: true,
      });
    });
  });

  describe('CRITICAL (design D10): non-monotonic golden is reported faithfully, never corrected', () => {
    /**
     * Same golden as above, EXCEPT FAIRLY_VALUED and UNDERVALUED are swapped: FAIRLY_VALUED now
     * means MORE than UNDERVALUED, breaking the expected HIGHLY_OVERVALUED -> HIGHLY_UNDERVALUED
     * ascending order. Hand-computed bucket means: -0.20, -0.04, 0.15, 0.05, 0.25 — the sequence
     * dips at UNDERVALUED (0.05 < 0.15), which MUST surface as isMonotonic: false. A calculator
     * that reorders, smooths, or reweights to "fix" this would make this exact test pass anyway —
     * catching that requires asserting the RAW disordered means below, not just the boolean.
     */
    function buildDisorderedGolden(): BacktestMetricsRow[] {
      return [
        {
          asOf: '2016-03-31',
          verdict: VERDICT.HIGHLY_OVERVALUED,
          compositeScore: 1,
          fwdReturn: -0.3,
        },
        {
          asOf: '2016-06-30',
          verdict: VERDICT.HIGHLY_OVERVALUED,
          compositeScore: 2,
          fwdReturn: -0.1,
        },
        { asOf: '2016-09-30', verdict: VERDICT.OVERVALUED, compositeScore: 3, fwdReturn: -0.08 },
        { asOf: '2016-12-31', verdict: VERDICT.OVERVALUED, compositeScore: 4, fwdReturn: 0.0 },
        { asOf: '2017-03-31', verdict: VERDICT.FAIRLY_VALUED, compositeScore: 5, fwdReturn: 0.13 },
        { asOf: '2017-06-30', verdict: VERDICT.FAIRLY_VALUED, compositeScore: 6, fwdReturn: 0.17 },
        { asOf: '2017-09-30', verdict: VERDICT.UNDERVALUED, compositeScore: 7, fwdReturn: 0.03 },
        { asOf: '2017-12-31', verdict: VERDICT.UNDERVALUED, compositeScore: 8, fwdReturn: 0.07 },
        {
          asOf: '2018-03-31',
          verdict: VERDICT.HIGHLY_UNDERVALUED,
          compositeScore: 9,
          fwdReturn: 0.2,
        },
        {
          asOf: '2018-06-30',
          verdict: VERDICT.HIGHLY_UNDERVALUED,
          compositeScore: 10,
          fwdReturn: 0.3,
        },
      ];
    }

    const report = computeBacktestMetrics(buildDisorderedGolden());

    it('reports the disordered per-bucket means EXACTLY as hand-computed — no smoothing, reordering, or reweighting', () => {
      expect(report.bucketMeans).toEqual([
        { verdict: VERDICT.HIGHLY_OVERVALUED, mean: expect.closeTo(-0.2, 10), n: 2 },
        { verdict: VERDICT.OVERVALUED, mean: expect.closeTo(-0.04, 10), n: 2 },
        { verdict: VERDICT.FAIRLY_VALUED, mean: expect.closeTo(0.15, 10), n: 2 },
        { verdict: VERDICT.UNDERVALUED, mean: expect.closeTo(0.05, 10), n: 2 },
        { verdict: VERDICT.HIGHLY_UNDERVALUED, mean: expect.closeTo(0.25, 10), n: 2 },
      ]);
    });

    it('reports isMonotonic false — the dip at UNDERVALUED is a valid finding, not corrected', () => {
      expect(report.isMonotonic).toBe(false);
    });
  });
});
