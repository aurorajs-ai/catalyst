/**
 * TDD spec for `deriveEngineVersionRows` — groups backtest-runs by `engineVersion` for the
 * comparison table (spec `backtesting-view`, "Engine-version comparison table").
 *
 * Hit-rate (add-gap-finder-postmortem-review, task 7.1): the PRD's "hit-rate por cubo del baremo"
 * is a V6 (`decision_review`) decision-level metric with no backing field on
 * `backtest-run`/`backtest-result` — it cannot be computed PER engine version (a real decision
 * isn't tagged with which engine version was live when it was made). Additive, honest compromise:
 * an OPTIONAL second argument (`gapFinderPostMortem.hitRateByVerdict`) is n-weighted into ONE
 * overall rate, attached IDENTICALLY to every row (it's the same real-world number, not a
 * per-version breakdown) — never fabricated, and `null` when omitted or when no cube has matured
 * data (same "— sin dato" contract as before this change).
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

  it('exposes monotonicity and spread as before (unchanged contract)', () => {
    const rows = deriveEngineVersionRows([makeRun('1.0.0', '2024-01-01T00:00:00Z')]);
    expect(rows[0].isMonotonic).toBe(true);
    expect(rows[0].topBottomSpread).toBe(0.17);
  });

  it('defaults hitRate to null when no verdict data is passed (backward compatible — additive only)', () => {
    const rows = deriveEngineVersionRows([makeRun('1.0.0', '2024-01-01T00:00:00Z')]);
    expect(rows[0].hitRate).toBeNull();
  });

  it('n-weights the hit-rate across verdict cubes into ONE overall rate, applied to every row', () => {
    const rows = deriveEngineVersionRows(
      [makeRun('1.0.0', '2024-01-01T00:00:00Z'), makeRun('1.1.0', '2024-06-01T00:00:00Z')],
      [
        { verdict: 'UNDERVALUED', rate: 80, n: 10 },
        { verdict: 'OVERVALUED', rate: 20, n: 10 },
      ],
    );

    // (80*10 + 20*10) / 20 = 50
    expect(rows.every((row) => row.hitRate?.rate === 50)).toBe(true);
    expect(rows.every((row) => row.hitRate?.n === 20)).toBe(true);
  });

  it('is null (sin-dato) when every verdict cube has n: 0 — never a fabricated rate', () => {
    const rows = deriveEngineVersionRows(
      [makeRun('1.0.0', '2024-01-01T00:00:00Z')],
      [
        { verdict: 'UNDERVALUED', rate: null, n: 0 },
        { verdict: 'OVERVALUED', rate: null, n: 0 },
      ],
    );

    expect(rows[0].hitRate).toEqual({ rate: null, n: 0 });
  });

  it('excludes cubes with n: 0 from the weighted average (they contribute no signal)', () => {
    const rows = deriveEngineVersionRows(
      [makeRun('1.0.0', '2024-01-01T00:00:00Z')],
      [
        { verdict: 'UNDERVALUED', rate: 60, n: 5 },
        { verdict: 'OVERVALUED', rate: null, n: 0 },
      ],
    );

    expect(rows[0].hitRate).toEqual({ rate: 60, n: 5 });
  });
});
