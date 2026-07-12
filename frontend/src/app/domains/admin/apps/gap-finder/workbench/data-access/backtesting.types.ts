/**
 * TypeScript mirror of the backend backtest report shape (design.md Decision 4). `backtest-run.
 * params` is exposed over GraphQL as the opaque `JSON` scalar (same convention as
 * `study.fullReport`) — the payload arrives untyped (`unknown`/`any`), so these interfaces are the
 * ONLY thing standing between the workbench and a silent shape mismatch. They mirror, field for
 * field:
 *   - backend/src/@app/gap-finder/backtest/application/backtest-runner.types.ts (`BacktestReport`)
 *   - backend/src/@app/gap-finder/engine/domain/calculators/backtest-metrics.ts
 *     (`BacktestMetricsReport`, `VerdictBucketMean`, `CompositeScoreQuintileMean`,
 *     `SubperiodBucketMeans`)
 *   - backend/src/@app/gap-finder/engine/domain/models/verdict.model.ts (`VERDICT`)
 *
 * Do NOT hand-roll field access on the raw `params` payload elsewhere — always go through
 * `parseBacktestReport` (backtesting.mapper.ts), which validates the shape before handing back a
 * `BacktestReport`.
 */

export const VERDICT = {
  HIGHLY_OVERVALUED: 'HIGHLY_OVERVALUED',
  OVERVALUED: 'OVERVALUED',
  FAIRLY_VALUED: 'FAIRLY_VALUED',
  UNDERVALUED: 'UNDERVALUED',
  HIGHLY_UNDERVALUED: 'HIGHLY_UNDERVALUED',
} as const;

export type Verdict = (typeof VERDICT)[keyof typeof VERDICT];

/** Fixed axis order — mirrors the backend calculator's `VERDICT_ORDER` (design D6). */
export const VERDICT_ORDER: readonly Verdict[] = [
  VERDICT.HIGHLY_OVERVALUED,
  VERDICT.OVERVALUED,
  VERDICT.FAIRLY_VALUED,
  VERDICT.UNDERVALUED,
  VERDICT.HIGHLY_UNDERVALUED,
];

/**
 * Mean `fwdReturn` for one verdict bucket — `mean`/`n` are both null/0 when the bucket has no
 * rows. `mean` is a FRACTION (e.g. `0.12` = 12%), NOT a percentage already — it mirrors the
 * engine's raw `close(asOf+N)/close(asOf) − 1` computation with no ×100 applied (verified:
 * `backend/.../backtest-metrics.spec.ts` golden set asserts means like `-0.2`, `0.12`, `0.25`).
 * Any UI that renders it must convert ×100 itself (see `monotonicity-chart.options.ts`).
 */
export interface VerdictBucketMean {
  verdict: Verdict;
  mean: number | null;
  n: number;
}

/** Mean `fwdReturn` for one `compositeScore` quintile (1 = lowest score .. 5 = highest); same
 * fraction convention as `VerdictBucketMean.mean` above. */
export interface CompositeScoreQuintileMean {
  quintile: number;
  mean: number | null;
  n: number;
}

/** Per-subperiod bucket means (design D6 — "the ordering holds up when the sample is chunked"). */
export interface SubperiodBucketMeans {
  subperiod: 'first' | 'second';
  bucketMeans: VerdictBucketMean[];
  isMonotonic: boolean;
}

export interface BacktestMetricsReport {
  /** Number of (asOf, company) cuts the calculator received for this horizon. */
  coverage: number;
  /** Ordered HIGHLY_OVERVALUED -> HIGHLY_UNDERVALUED (design D6). */
  bucketMeans: VerdictBucketMean[];
  /** Whether the non-null bucket means are non-decreasing in that fixed order. */
  isMonotonic: boolean;
  /** Ordered quintile 1 (lowest compositeScore) .. 5 (highest). */
  quintileMeans: CompositeScoreQuintileMean[];
  /**
   * HIGHLY_UNDERVALUED mean minus HIGHLY_OVERVALUED mean; null when either bucket has no data.
   * A FRACTION, same convention as `VerdictBucketMean.mean` (e.g. `0.45` = 45%, verified:
   * `backtest-metrics.spec.ts` asserts `topBottomSpread ≈ 0.45`) — convert ×100 for display.
   */
  topBottomSpread: number | null;
  /** The period chopped into two halves by `asOf`, each re-scored independently. */
  subperiodStability: SubperiodBucketMeans[];
}

export interface BacktestCoverage {
  total: number;
  computed: number;
  skipped: number;
}

/**
 * The persisted report (design D7): one `computeBacktestMetrics` result PER horizon (6/12/24
 * months), scoped to a single `engineVersion` (comparability across engine versions is out of
 * scope for a single report — that comparison is the engine-version table's job, across reports).
 */
export interface BacktestReport {
  engineVersion: string;
  coverage: BacktestCoverage;
  horizons: {
    fwdReturn6M: BacktestMetricsReport;
    fwdReturn12M: BacktestMetricsReport;
    fwdReturn24M: BacktestMetricsReport;
  };
}

/** The horizon V9 targets by default when no other selection is made (design.md Decision 4). */
export const DEFAULT_HORIZON = 'fwdReturn12M' as const;
