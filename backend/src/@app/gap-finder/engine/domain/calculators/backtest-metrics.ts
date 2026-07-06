import { Verdict, VERDICT } from '../models';

/**
 * One row the `BacktestRunner` already wrote to `backtest-result`, shaped down to what the
 * calculator needs. `fwdReturn` is a SINGLE horizon's realized return (the runner calls this
 * calculator once per horizon — 6/12/24 months — mapping the same rows through a different
 * `fwdReturn*` field each time; the calculator itself is horizon-agnostic).
 */
export interface BacktestMetricsRow {
  asOf: string;
  verdict: Verdict;
  compositeScore: number;
  fwdReturn: number | null;
}

/** Mean `fwdReturn` for one verdict bucket — `mean`/`n` both null/0 when the bucket has no rows. */
export interface VerdictBucketMean {
  verdict: Verdict;
  mean: number | null;
  n: number;
}

/** Mean `fwdReturn` for one `compositeScore` quintile (1 = lowest score .. 5 = highest). */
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
  /** Number of rows the calculator received — the (asOf, company) cuts that produced a result. */
  coverage: number;
  /** Ordered HIGHLY_OVERVALUED -> HIGHLY_UNDERVALUED — the DoD's primary axis (design D6). */
  bucketMeans: VerdictBucketMean[];
  /** Whether the non-null bucket means are non-decreasing in that fixed order — reported, not forced. */
  isMonotonic: boolean;
  /** Ordered quintile 1 (lowest compositeScore) .. 5 (highest) — the continuous view. */
  quintileMeans: CompositeScoreQuintileMean[];
  /** HIGHLY_UNDERVALUED mean minus HIGHLY_OVERVALUED mean; null when either bucket has no data. */
  topBottomSpread: number | null;
  /** The period chopped into two halves by `asOf`, each re-scored the same way. */
  subperiodStability: SubperiodBucketMeans[];
}

/** Fixed axis order — mirrors `VERDICT`'s declaration order (the DoD's primary axis, design D6). */
const VERDICT_ORDER: Verdict[] = [
  VERDICT.HIGHLY_OVERVALUED,
  VERDICT.OVERVALUED,
  VERDICT.FAIRLY_VALUED,
  VERDICT.UNDERVALUED,
  VERDICT.HIGHLY_UNDERVALUED,
];

const QUINTILE_COUNT = 5;

function meanOf(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function computeBucketMeans(rows: BacktestMetricsRow[]): VerdictBucketMean[] {
  return VERDICT_ORDER.map((verdict) => {
    const values = rows
      .filter((row) => row.verdict === verdict && row.fwdReturn !== null)
      .map((row) => row.fwdReturn as number);

    return { verdict, mean: meanOf(values), n: values.length };
  });
}

/**
 * Reports the OBSERVED ordering honestly (design D10): non-null bucket means, in the fixed
 * HIGHLY_OVERVALUED -> HIGHLY_UNDERVALUED axis order, must be non-decreasing. Buckets with no
 * data (`mean: null`) are skipped from the comparison — they contribute no evidence either way,
 * never treated as a violation.
 */
function checkMonotonic(bucketMeans: VerdictBucketMean[]): boolean {
  const nonNullMeans = bucketMeans
    .filter((bucket): bucket is VerdictBucketMean & { mean: number } => bucket.mean !== null)
    .map((bucket) => bucket.mean);

  for (let index = 1; index < nonNullMeans.length; index += 1) {
    if (nonNullMeans[index] < nonNullMeans[index - 1]) {
      return false;
    }
  }

  return true;
}

function computeTopBottomSpread(bucketMeans: VerdictBucketMean[]): number | null {
  const worst = bucketMeans[0].mean; // HIGHLY_OVERVALUED
  const best = bucketMeans[bucketMeans.length - 1].mean; // HIGHLY_UNDERVALUED

  if (worst === null || best === null) {
    return null;
  }

  return best - worst;
}

/** Quintile 1 = lowest `compositeScore` .. quintile 5 = highest, split as evenly as `n` allows. */
function computeQuintileMeans(rows: BacktestMetricsRow[]): CompositeScoreQuintileMean[] {
  const sorted = [...rows].sort((a, b) => a.compositeScore - b.compositeScore);
  const n = sorted.length;
  const buckets: BacktestMetricsRow[][] = Array.from({ length: QUINTILE_COUNT }, () => []);

  sorted.forEach((row, index) => {
    const quintileIndex =
      n === 0 ? 0 : Math.min(QUINTILE_COUNT - 1, Math.floor((index * QUINTILE_COUNT) / n));
    buckets[quintileIndex].push(row);
  });

  return buckets.map((bucketRows, index) => {
    const values = bucketRows
      .filter((row) => row.fwdReturn !== null)
      .map((row) => row.fwdReturn as number);

    return { quintile: index + 1, mean: meanOf(values), n: values.length };
  });
}

/** Chops the period (sorted by `asOf`) into two contiguous halves and re-scores each independently. */
function computeSubperiodStability(rows: BacktestMetricsRow[]): SubperiodBucketMeans[] {
  const sorted = [...rows].sort((a, b) => (a.asOf < b.asOf ? -1 : a.asOf > b.asOf ? 1 : 0));
  const midpoint = Math.ceil(sorted.length / 2);
  const firstHalf = sorted.slice(0, midpoint);
  const secondHalf = sorted.slice(midpoint);

  const firstBucketMeans = computeBucketMeans(firstHalf);
  const secondBucketMeans = computeBucketMeans(secondHalf);

  return [
    {
      subperiod: 'first',
      bucketMeans: firstBucketMeans,
      isMonotonic: checkMonotonic(firstBucketMeans),
    },
    {
      subperiod: 'second',
      bucketMeans: secondBucketMeans,
      isMonotonic: checkMonotonic(secondBucketMeans),
    },
  ];
}

/**
 * Pure metrics calculator (design D6, family of `calculators/shared/statistics.ts`): reports the
 * OBSERVED relationship between the baremo's verdict/score and realized forward returns, exactly
 * as computed — NEVER built to force an ordering (design D10). If the five buckets don't order,
 * `isMonotonic: false` and the raw disordered means are what this function returns; no smoothing,
 * reweighting, or reordering happens anywhere in this file. No dependency injection, no I/O — the
 * `BacktestRunner` invokes this with rows it already wrote, once per `fwdReturn` horizon.
 */
export function computeBacktestMetrics(rows: BacktestMetricsRow[]): BacktestMetricsReport {
  const bucketMeans = computeBucketMeans(rows);

  return {
    coverage: rows.length,
    bucketMeans,
    isMonotonic: checkMonotonic(bucketMeans),
    quintileMeans: computeQuintileMeans(rows),
    topBottomSpread: computeTopBottomSpread(bucketMeans),
    subperiodStability: computeSubperiodStability(rows),
  };
}
