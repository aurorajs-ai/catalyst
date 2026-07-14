/**
 * Groups backtest-runs by `engineVersion` for the comparison table (spec `backtesting-view`,
 * "Engine-version comparison table"). Pure, testable — no data-access.
 *
 * Hit-rate (add-gap-finder-postmortem-review, task 7.1): the PRD's "hit-rate por cubo del baremo"
 * is a V6 `decision_review` decision-level metric with no backing field on `backtest-run`/
 * `backtest-result`, and it cannot be broken down PER engine version — a real decision isn't
 * tagged with which engine version was live when it was made. The optional `hitRateByVerdict`
 * argument (the SAME `gapFinderPostMortem.hitRateByVerdict` the V6 view reads) is n-weighted into
 * ONE overall rate and attached IDENTICALLY to every row: not a fabricated per-version split, just
 * the real-world number the table previously hardcoded to `null`. Omitting the argument (or every
 * cube having `n: 0`) keeps the honest "— sin dato" `null` this column always had.
 */
import { parseBacktestReport } from '../../data-access/backtesting.mapper';
import { type BacktestReport } from '../../data-access/backtesting.types';

export interface EngineVersionHitRate {
  rate: number | null;
  n: number;
}

export interface EngineVersionRow {
  engineVersion: string;
  isMonotonic: boolean;
  topBottomSpread: number | null;
  n: number;
  /** Whether this row's underlying run has the globally most-recent `startedAt` among the input. */
  isMostRecent: boolean;
  /** Overall hit-rate (n-weighted across verdict cubes), IDENTICAL on every row. `null` = sin-dato. */
  hitRate: EngineVersionHitRate | null;
}

interface EngineVersionRunLike {
  engineVersion: string;
  startedAt: string;
  status: string;
  params: unknown;
}

/**
 * Structural subset of `GapFinderHitRateBucket` (index signature so the REAL
 * `gapFinderPostMortem.hitRateByVerdict` array — which also carries `verdict` — is assignable
 * as-is, without callers stripping fields first).
 */
interface HitRateBucketLike {
  rate: number | null;
  n: number;
  [key: string]: unknown;
}

function combineHitRate(buckets: HitRateBucketLike[] | undefined): EngineVersionHitRate | null {
  if (!buckets) return null;

  const withData = buckets.filter((bucket) => bucket.n > 0 && bucket.rate !== null);
  const n = withData.reduce((sum, bucket) => sum + bucket.n, 0);

  if (n === 0) return { rate: null, n: 0 };

  const weightedSum = withData.reduce((sum, bucket) => sum + (bucket.rate as number) * bucket.n, 0);

  return { rate: Math.round((weightedSum / n) * 10) / 10, n };
}

/** Picks, per `engineVersion`, the most recent run whose `params.report` parses successfully. */
export function deriveEngineVersionRows(
  runs: EngineVersionRunLike[],
  hitRateByVerdict?: HitRateBucketLike[],
): EngineVersionRow[] {
  const latestByVersion = new Map<string, { run: EngineVersionRunLike; report: BacktestReport }>();

  for (const run of runs) {
    const report = parseBacktestReport(run.params);
    if (report === null) continue;

    const existing = latestByVersion.get(run.engineVersion);
    if (existing === undefined || run.startedAt > existing.run.startedAt) {
      latestByVersion.set(run.engineVersion, { run, report });
    }
  }

  const globalMostRecentStartedAt = [...latestByVersion.values()].reduce<string | null>(
    (max, { run }) => (max === null || run.startedAt > max ? run.startedAt : max),
    null,
  );

  const hitRate = combineHitRate(hitRateByVerdict);

  return [...latestByVersion.entries()].map(([engineVersion, { run, report }]) => {
    const metrics = report.horizons.fwdReturn12M;
    return {
      engineVersion,
      isMonotonic: metrics.isMonotonic,
      topBottomSpread: metrics.topBottomSpread,
      n: metrics.bucketMeans.reduce((sum, bucket) => sum + bucket.n, 0),
      isMostRecent: run.startedAt === globalMostRecentStartedAt,
      hitRate,
    };
  });
}
