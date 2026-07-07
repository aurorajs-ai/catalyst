/**
 * TDD spec for `deriveEngineVersionRows` — groups backtest-runs by `engineVersion` for the
 * comparison table (spec `backtesting-view`, "Engine-version comparison table").
 *
 * NOTE: there is deliberately NO hit-rate derivation. The PRD's "hit-rate por cubo del baremo" is a
 * baremo-validation / V6 (`decision_review`) decision-level metric with no backing field on
 * `backtest-run`/`backtest-result`. The table renders its hit-rate column as the first-class
 * "— sin dato" state instead of a fabricated proxy (see `engine-version-table.component.ts`), so
 * this derivation carries no `hitRate` field at all.
 */
import type { VerdictBucketMean } from '../../data-access/backtesting.types';
import { deriveEngineVersionRows } from './engine-version-table.derive';

function bucket(
  verdict: VerdictBucketMean['verdict'],
  mean: number | null,
  n = 8,
): VerdictBucketMean {
  return { verdict, mean, n };
}

const ALL_BUCKETS: VerdictBucketMean[] = [
  bucket('HIGHLY_OVERVALUED', -0.05),
  bucket('OVERVALUED', -0.01),
  bucket('FAIRLY_VALUED', 0.02),
  bucket('UNDERVALUED', 0.06),
  bucket('HIGHLY_UNDERVALUED', 0.12),
];

describe('deriveEngineVersionRows', () => {
  const metricsFor = (bucketMeans: VerdictBucketMean[]) => ({
    coverage: 40,
    bucketMeans,
    isMonotonic: true,
    quintileMeans: [],
    topBottomSpread: 0.17,
    subperiodStability: [],
  });

  function makeRun(engineVersion: string, startedAt: string, bucketMeans = ALL_BUCKETS) {
    const metrics = metricsFor(bucketMeans);
    return {
      engineVersion,
      startedAt,
      status: 'DONE',
      params: {
        report: {
          engineVersion,
          coverage: { total: 50, computed: 40, skipped: 10 },
          horizons: { fwdReturn6M: metrics, fwdReturn12M: metrics, fwdReturn24M: metrics },
        },
      },
    };
  }

  it('groups multiple runs of the same engineVersion into ONE row, keeping the most recent', () => {
    const runs = [
      makeRun('1.0.0', '2024-01-01T00:00:00Z'),
      makeRun('1.0.0', '2024-06-01T00:00:00Z'), // more recent — should win
    ];

    const rows = deriveEngineVersionRows(runs);
    expect(rows).toHaveLength(1);
    expect(rows[0].engineVersion).toBe('1.0.0');
  });

  it('marks the row with the globally most-recent startedAt as isMostRecent', () => {
    const runs = [
      makeRun('1.0.0', '2024-01-01T00:00:00Z'),
      makeRun('1.1.0', '2024-06-01T00:00:00Z'),
    ];

    const rows = deriveEngineVersionRows(runs);
    const v100 = rows.find((r) => r.engineVersion === '1.0.0');
    const v110 = rows.find((r) => r.engineVersion === '1.1.0');

    expect(v100?.isMostRecent).toBe(false);
    expect(v110?.isMostRecent).toBe(true);
  });

  it('skips runs whose params.report does not parse (never throws, never fabricates a row)', () => {
    const badRun = {
      engineVersion: '2.0.0',
      startedAt: '2024-01-01T00:00:00Z',
      status: 'DONE',
      params: null,
    };
    const rows = deriveEngineVersionRows([badRun]);
    expect(rows).toHaveLength(0);
  });

  it('sums bucketMeans.n into the row n', () => {
    const rows = deriveEngineVersionRows([makeRun('1.0.0', '2024-01-01T00:00:00Z')]);
    // ALL_BUCKETS has 5 buckets of n=8 each = 40.
    expect(rows[0].n).toBe(40);
  });

  it('exposes monotonicity and spread but NO hitRate field (hit-rate is deferred, rendered "sin dato")', () => {
    const rows = deriveEngineVersionRows([makeRun('1.0.0', '2024-01-01T00:00:00Z')]);
    expect(rows[0].isMonotonic).toBe(true);
    expect(rows[0].topBottomSpread).toBe(0.17);
    // The row shape must NOT carry a fabricated hit-rate — the column is "— sin dato" by design.
    expect('hitRate' in rows[0]).toBe(false);
  });
});
