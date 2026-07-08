/**
 * TDD spec for `parseBacktestReport` — the ONLY sanctioned way to read `backtest-run.params.report`
 * (an opaque GraphQL `JSON` scalar, typed `any` by codegen) into the typed `BacktestReport` shape.
 *
 * Every case must FAIL if the corresponding guard is removed: a malformed/absent report must NEVER
 * throw and must NEVER be coerced into a "close enough" object — callers rely on `null` to drive the
 * page's `error`/`degraded` derivation honestly (design.md Decision 4: "lectura honesta").
 */
import '@angular/compiler';
import { parseBacktestReport } from './backtesting.mapper';
import type { BacktestMetricsReport, BacktestReport } from './backtesting.types';

function validReport(): BacktestReport {
  const metrics: BacktestMetricsReport = {
    coverage: 40,
    bucketMeans: [
      { verdict: 'HIGHLY_OVERVALUED', mean: -0.05, n: 8 },
      { verdict: 'OVERVALUED', mean: -0.01, n: 8 },
      { verdict: 'FAIRLY_VALUED', mean: 0.02, n: 8 },
      { verdict: 'UNDERVALUED', mean: 0.06, n: 8 },
      { verdict: 'HIGHLY_UNDERVALUED', mean: 0.12, n: 8 },
    ],
    isMonotonic: true,
    quintileMeans: [
      { quintile: 1, mean: -0.04, n: 8 },
      { quintile: 2, mean: 0, n: 8 },
      { quintile: 3, mean: 0.02, n: 8 },
      { quintile: 4, mean: 0.05, n: 8 },
      { quintile: 5, mean: 0.1, n: 8 },
    ],
    topBottomSpread: 0.17,
    subperiodStability: [
      {
        subperiod: 'first' as const,
        bucketMeans: [
          { verdict: 'HIGHLY_OVERVALUED', mean: -0.06, n: 4 },
          { verdict: 'OVERVALUED', mean: -0.02, n: 4 },
          { verdict: 'FAIRLY_VALUED', mean: 0.01, n: 4 },
          { verdict: 'UNDERVALUED', mean: 0.05, n: 4 },
          { verdict: 'HIGHLY_UNDERVALUED', mean: 0.1, n: 4 },
        ],
        isMonotonic: true,
      },
      {
        subperiod: 'second' as const,
        bucketMeans: [
          { verdict: 'HIGHLY_OVERVALUED', mean: -0.04, n: 4 },
          { verdict: 'OVERVALUED', mean: 0, n: 4 },
          { verdict: 'FAIRLY_VALUED', mean: 0.03, n: 4 },
          { verdict: 'UNDERVALUED', mean: 0.07, n: 4 },
          { verdict: 'HIGHLY_UNDERVALUED', mean: 0.14, n: 4 },
        ],
        isMonotonic: true,
      },
    ],
  };

  return {
    engineVersion: '1.1.0',
    coverage: { total: 50, computed: 40, skipped: 10 },
    horizons: {
      fwdReturn6M: metrics,
      fwdReturn12M: metrics,
      fwdReturn24M: metrics,
    },
  };
}

describe('parseBacktestReport', () => {
  it('parses a valid params.report into the typed BacktestReport', () => {
    const report = validReport();
    const result = parseBacktestReport({ report });

    expect(result).not.toBeNull();
    expect(result?.engineVersion).toBe('1.1.0');
    expect(result?.horizons.fwdReturn12M.bucketMeans).toHaveLength(5);
    expect(result?.horizons.fwdReturn12M.isMonotonic).toBe(true);
  });

  it('returns null when params is null', () => {
    expect(parseBacktestReport(null)).toBeNull();
  });

  it('returns null when params is undefined', () => {
    expect(parseBacktestReport(undefined)).toBeNull();
  });

  it('returns null when params has no `report` key', () => {
    expect(parseBacktestReport({ someOtherKey: 1 })).toBeNull();
  });

  it('returns null when params.report is null', () => {
    expect(parseBacktestReport({ report: null })).toBeNull();
  });

  it('returns null when params is a primitive (string), not an object', () => {
    expect(parseBacktestReport('not-an-object')).toBeNull();
  });

  it('returns null (never throws) when report.engineVersion is missing', () => {
    const broken = validReport() as unknown as Record<string, unknown>;
    delete (broken as { engineVersion?: string }).engineVersion;
    expect(() => parseBacktestReport({ report: broken })).not.toThrow();
    expect(parseBacktestReport({ report: broken })).toBeNull();
  });

  it('returns null when horizons is missing a required horizon key', () => {
    const broken = validReport();
    const brokenHorizons = { ...broken.horizons } as Record<string, unknown>;
    delete brokenHorizons['fwdReturn24M'];
    const result = parseBacktestReport({ report: { ...broken, horizons: brokenHorizons } });
    expect(result).toBeNull();
  });

  it('returns null when a horizon report has bucketMeans as a non-array', () => {
    const broken = validReport();
    const corruptedHorizon = { ...broken.horizons.fwdReturn12M, bucketMeans: 'not-an-array' };
    const result = parseBacktestReport({
      report: { ...broken, horizons: { ...broken.horizons, fwdReturn12M: corruptedHorizon } },
    });
    expect(result).toBeNull();
  });

  it('returns null when coverage is malformed (missing skipped)', () => {
    const broken = validReport();
    const corruptedCoverage = { total: 50, computed: 40 };
    const result = parseBacktestReport({ report: { ...broken, coverage: corruptedCoverage } });
    expect(result).toBeNull();
  });
});
