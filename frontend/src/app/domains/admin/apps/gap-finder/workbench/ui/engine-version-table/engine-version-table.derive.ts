/**
 * Groups backtest-runs by `engineVersion` for the comparison table (spec `backtesting-view`,
 * "Engine-version comparison table"). Pure, testable — no data-access.
 *
 * NOTE — hit-rate is intentionally NOT derived here. The PRD's "hit-rate por cubo del baremo" is a
 * baremo-validation / V6 metric sourced from `decision_review` (decision-level accuracy), which
 * does not exist on `backtest-run`/`backtest-result`. Rather than fabricate a proxy from bucket
 * means, the table renders its hit-rate column as the first-class "— sin dato" state (via
 * `NullableValue`) until the real V6 data source lands. See `engine-version-table.component.ts`.
 */
import { parseBacktestReport } from '../../data-access/backtesting.mapper';
import { type BacktestReport } from '../../data-access/backtesting.types';

export interface EngineVersionRow {
  engineVersion: string;
  isMonotonic: boolean;
  topBottomSpread: number | null;
  n: number;
  /** Whether this row's underlying run has the globally most-recent `startedAt` among the input. */
  isMostRecent: boolean;
}

interface EngineVersionRunLike {
  engineVersion: string;
  startedAt: string;
  status: string;
  params: unknown;
}

/** Picks, per `engineVersion`, the most recent run whose `params.report` parses successfully. */
export function deriveEngineVersionRows(runs: EngineVersionRunLike[]): EngineVersionRow[] {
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

  return [...latestByVersion.entries()].map(([engineVersion, { run, report }]) => {
    const metrics = report.horizons.fwdReturn12M;
    return {
      engineVersion,
      isMonotonic: metrics.isMonotonic,
      topBottomSpread: metrics.topBottomSpread,
      n: metrics.bucketMeans.reduce((sum, bucket) => sum + bucket.n, 0),
      isMostRecent: run.startedAt === globalMostRecentStartedAt,
    };
  });
}
