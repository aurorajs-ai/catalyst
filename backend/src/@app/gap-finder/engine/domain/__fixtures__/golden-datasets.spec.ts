import { computeEngineResult } from '../compute-engine-result';
import { GOLDEN_AAPL_INPUT } from './golden-aapl.fixture';
import { GOLDEN_MICROCAP_NO_ESTIMATES_INPUT } from './golden-microcap-no-estimates.fixture';
import { GOLDEN_NO_EARNINGS_INPUT } from './golden-no-earnings.fixture';

/**
 * Golden datasets — the DoD's regression lock (PRD NFR-09, spec "Determinism pinned by golden
 * datasets"). Every expected value below was computed independently BEFORE running the engine —
 * see the block-5 section of the final report for the full worked arithmetic (median/CAGR/gap
 * formulas applied by hand or via a from-scratch verification script, never by calling the
 * calculators under test) — then cross-checked against this exact engine run. They matched
 * (within float precision), so this run's output is what gets frozen here.
 *
 * Changing ANY calculator formula or ANY `ENGINE_PARAMETERS` value WILL break one of these tests
 * visibly. When that happens on purpose (a deliberate recalibration), the fixture's expected
 * values must be regenerated AND `ENGINE_VERSION` bumped in `engine-parameters.ts` in the SAME
 * commit (D3) — never adjust the expected values to "make it pass" without that bump.
 */
describe('Golden dataset (a) — AAPL large-cap, real ingested BD dev data + 8 real peers', () => {
  const result = computeEngineResult(GOLDEN_AAPL_INPUT);

  it('stamps the engine version', () => {
    expect(result.engineVersion).toBe('1.1.0');
  });

  it('rates the composite score and verdict (hand-verified: 0.5294, HIGHLY_OVERVALUED)', () => {
    expect(result.notRated).toBe(false);
    expect(result.compositeScore).toBeCloseTo(0.5294, 10);
    expect(result.verdict).toBe('HIGHLY_OVERVALUED');
  });

  it('traces every multiple in the gap breakdown (hand-verified gaps and weights)', () => {
    const byMultiple = new Map(result.gapBreakdown.multiples.map((m) => [m.multiple, m]));

    const evEbitda = byMultiple.get('evEbitda')!;
    expect(evEbitda.companyValue).toBeCloseTo(21.99341535862408, 8);
    expect(evEbitda.peerMedianValue).toBeCloseTo(12.939303853035641, 8);
    expect(evEbitda.validPeerCount).toBe(7);
    expect(evEbitda.rawGap).toBeCloseTo(0.6997371426179383, 8);
    expect(evEbitda.growthAdjustedGap).toBeCloseTo(0.7455344687056757, 8);
    expect(evEbitda.effectiveWeight).toBeCloseTo(0.35, 10);

    const peFwd = byMultiple.get('peFwd')!;
    expect(peFwd.companyValue).toBeCloseTo(25.1284980011422, 8);
    expect(peFwd.peerMedianValue).toBeCloseTo(15.594194504160308, 8);
    expect(peFwd.rawGap).toBeCloseTo(0.611400832177531, 8);
    expect(peFwd.growthAdjustedGap).toBeCloseTo(0.6571981582652686, 8);

    const pFcf = byMultiple.get('pFcf')!;
    expect(pFcf.companyValue).toBeCloseTo(31.387001731347514, 8);
    expect(pFcf.peerMedianValue).toBeCloseTo(31.392460349957688, 8);
    expect(pFcf.rawGap).toBeCloseTo(-0.0001738831091708641, 8);
    expect(pFcf.growthAdjustedGap).toBeCloseTo(0.045623442978566645, 8);

    const evSales = byMultiple.get('evSales')!;
    expect(evSales.companyValue).toBeCloseTo(7.632726276609293, 8);
    expect(evSales.peerMedianValue).toBeCloseTo(4.912783138439699, 8);
    expect(evSales.validPeerCount).toBe(8);
    expect(evSales.rawGap).toBeCloseTo(0.5536460823779509, 8);
    expect(evSales.growthAdjustedGap).toBeCloseTo(0.5994434084656883, 8);

    expect(result.gapBreakdown.excludedMultiples).toEqual([]);
    expect(result.gapBreakdown.debtPenalty).toBe(0);
    expect(result.gapBreakdown.peerGroupWeak).toBe(false);
  });

  it('computes the fair value range, bull gated by the ROIC/CAGR quality gate', () => {
    expect(result.fairValueRange!.bear).toBeCloseTo(136.5271728839235, 6);
    expect(result.fairValueRange!.base).toBeCloseTo(130.27459342752155, 6);
    expect(result.fairValueRange!.bull).toBeNull();
    expect(result.fairValueRange!.bullGated).toBe(true);
  });

  it('computes the inverse DCF, classified as "exigente"', () => {
    expect(result.inverseDcf!.converged).toBe(true);
    expect(result.inverseDcf!.impliedGrowth).toBeCloseTo(0.1383514404296875, 4);
    expect(result.inverseDcf!.historicalCagr).toBeCloseTo(0.061266824126846364, 8);
    expect(result.inverseDcf!.plausibility).toBe('exigente');
  });

  it('computes the 5-year market share series, CURRENCY-NORMALIZED (all 8 peers present every year, Fase 2b)', () => {
    // Fase 2b (G2 fix): denominator now sums peer revenue × fxRate in USD, using the frozen FX
    // table documented in golden-aapl.fixture.ts. Recomputed INDEPENDENTLY (from-scratch script,
    // never by reading computeMarketShare's own output) — see that fixture's doc comment for the
    // full per-year peer-sum arithmetic. The PRE-FX values here (~2-3%) were themselves wrong:
    // SONY (JPY) and TSM (TWD) were being summed as if their raw magnitudes were USD, inflating
    // the denominator ~150x/30x and crushing AAPL's apparent share. Post-fix, AAPL's real share
    // of its (much smaller, correctly-converted) peer group is far higher — this swing is the
    // bug being fixed, not a regression.
    const byYear = new Map(result.marketShare.map((y) => [y.fiscalYear, y]));
    expect(byYear.get(2021)!.revenueSharePct).toBeCloseTo(52.47481142496987, 6);
    expect(byYear.get(2022)!.revenueSharePct).toBeCloseTo(50.87898029927782, 6);
    expect(byYear.get(2023)!.revenueSharePct).toBeCloseTo(46.14045122383919, 6);
    expect(byYear.get(2024)!.revenueSharePct).toBeCloseTo(39.24209176539314, 6);
    expect(byYear.get(2025)!.revenueSharePct).toBeCloseTo(33.73063037419639, 6);
    expect(byYear.get(2025)!.peersIncluded).toHaveLength(8);
  });

  it('computes the 5-year relative debt series', () => {
    const byYear = new Map(result.relativeDebt.map((y) => [y.fiscalYear, y]));
    expect(byYear.get(2021)!.companyNetDebtToEbitda).toBeCloseTo(0.8249577702702703, 8);
    expect(byYear.get(2021)!.peerMedianNetDebtToEbitda).toBeCloseTo(0.29062785609953673, 8);
    expect(byYear.get(2021)!.validPeerCount).toBe(8);
    expect(byYear.get(2025)!.companyNetDebtToEbitda).toBeCloseTo(0.5292846905357032, 8);
    expect(byYear.get(2025)!.peerMedianNetDebtToEbitda).toBeCloseTo(0.1588279747946789, 8);
    expect(byYear.get(2025)!.validPeerCount).toBe(7);
  });

  it('evaluates the 5 fulfilled vintages (2021-2025) with a small positive bias, no haircut', () => {
    expect(result.trackRecord.insufficientData).toBe(false);
    expect(result.trackRecord.evaluatedVintages).toHaveLength(5);
    expect(result.trackRecord.bias).toBeCloseTo(0.0019787935888657274, 8);
    expect(result.trackRecord.suggestedHaircut).toBe(0);
  });

  it('has no previous study (first study for AAPL in this golden set)', () => {
    expect(result.delta.hasPrevious).toBe(false);
    expect(result.delta.attribution).toBeNull();
  });
});

describe('Golden dataset (b) — synthetic no-earnings company (weight redistribution)', () => {
  const result = computeEngineResult(GOLDEN_NO_EARNINGS_INPUT);

  it('excludes evEbitda and pFcf, redistributes to peFwd/evSales, rates UNDERVALUED', () => {
    expect(result.notRated).toBe(false);
    expect(result.compositeScore).toBeCloseTo(-0.1196, 10);
    expect(result.verdict).toBe('UNDERVALUED');

    const excluded = result.gapBreakdown.excludedMultiples.map((m) => m.multiple).sort();
    expect(excluded).toEqual(['evEbitda', 'pFcf']);

    const byMultiple = new Map(result.gapBreakdown.multiples.map((m) => [m.multiple, m]));
    expect(byMultiple.get('peFwd')!.rawGap).toBeCloseTo(-0.2, 10);
    expect(byMultiple.get('peFwd')!.effectiveWeight).toBeCloseTo(0.75, 10);
    expect(byMultiple.get('evSales')!.rawGap).toBeCloseTo(1.1 / 9.05, 10);
    expect(byMultiple.get('evSales')!.effectiveWeight).toBeCloseTo(0.25, 10);
  });

  it('computes an equal bear/base fair value (no debt penalty, no growth data) with bull gated', () => {
    expect(result.fairValueRange!.bear).toBeCloseTo(25, 10);
    expect(result.fairValueRange!.base).toBeCloseTo(25, 10);
    expect(result.fairValueRange!.bull).toBeNull();
    expect(result.fairValueRange!.bullGated).toBe(true);
  });

  it('degrades the inverse DCF honestly (negative FCF)', () => {
    expect(result.inverseDcf!.converged).toBe(false);
    expect(result.inverseDcf!.impliedGrowth).toBeNull();
    expect(result.inverseDcf!.reason).toBeDefined();
  });

  it('degrades market share for the year peers have no data, computes the other', () => {
    const byYear = new Map(result.marketShare.map((y) => [y.fiscalYear, y]));
    expect(byYear.get(2022)!.revenueSharePct).toBeNull();
    expect(byYear.get(2023)!.revenueSharePct).toBeCloseTo(25.806451612903224, 8);
  });

  it('is insufficientData for track record (no fulfilled vintages) and first study for delta', () => {
    expect(result.trackRecord.insufficientData).toBe(true);
    expect(result.delta.hasPrevious).toBe(false);
  });
});

describe('Golden dataset (c) — synthetic profitable micro-cap without analyst estimates', () => {
  const result = computeEngineResult(GOLDEN_MICROCAP_NO_ESTIMATES_INPUT);

  it('excludes only peFwd (no forward estimate), rates FAIRLY_VALUED on the other 3 multiples', () => {
    expect(result.notRated).toBe(false);
    expect(result.compositeScore).toBeCloseTo(-0.0057, 10);
    expect(result.verdict).toBe('FAIRLY_VALUED');

    const excluded = result.gapBreakdown.excludedMultiples.map((m) => m.multiple);
    expect(excluded).toEqual(['peFwd']);

    const byMultiple = new Map(result.gapBreakdown.multiples.map((m) => [m.multiple, m]));
    expect(byMultiple.get('pFcf')!.rawGap).toBe(0);
    expect(byMultiple.get('evEbitda')!.rawGap).toBeCloseTo(-0.00879120879120887, 10);
    expect(byMultiple.get('evSales')!.rawGap).toBeCloseTo(-0.008791208791208954, 10);
  });

  it('returns a null fair value range with a reason (no forward EPS estimate at all)', () => {
    expect(result.fairValueRange!.bear).toBeNull();
    expect(result.fairValueRange!.base).toBeNull();
    expect(result.fairValueRange!.bull).toBeNull();
    expect(result.fairValueRange!.reason).toBeDefined();
    // the composite score/verdict above are UNAFFECTED by the missing range (design D5)
    expect(result.notRated).toBe(false);
  });

  it('still converges the inverse DCF from FCF alone, with a null (not computable) historical CAGR', () => {
    expect(result.inverseDcf!.converged).toBe(true);
    expect(result.inverseDcf!.impliedGrowth).toBeCloseTo(0.1161956787109375, 4);
    expect(result.inverseDcf!.historicalCagr).toBeNull();
    expect(result.inverseDcf!.plausibility).toBeNull();
  });

  it('computes market share and relative debt from the single available year', () => {
    expect(result.marketShare[0].revenueSharePct).toBeCloseTo(32.25806451612903, 8);
    expect(result.relativeDebt[0].companyNetDebtToEbitda).toBeCloseTo(0.5, 10);
    expect(result.relativeDebt[0].peerMedianNetDebtToEbitda).toBeCloseTo(0.6818181818181818, 8);
  });

  it('is insufficientData for track record (no vintages at all) and first study for delta', () => {
    expect(result.trackRecord.insufficientData).toBe(true);
    expect(result.trackRecord.evaluatedVintages).toHaveLength(0);
    expect(result.delta.hasPrevious).toBe(false);
  });
});
