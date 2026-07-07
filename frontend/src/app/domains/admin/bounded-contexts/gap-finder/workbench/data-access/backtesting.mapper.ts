/**
 * Pure parser for the opaque `backtest-run.params` GraphQL `JSON` scalar (codegen types it `any`).
 * This is the ONLY sanctioned way to read `.report` off that payload — see backtesting.types.ts.
 *
 * Defensive by design (design.md Decision 4, "lectura honesta"): a missing or malformed report
 * NEVER throws and NEVER gets coerced into a "close enough" shape — it returns `null` so the page
 * can render its `error`/`degraded` state honestly instead of silently rendering garbage.
 */
import type {
  BacktestCoverage,
  BacktestMetricsReport,
  BacktestReport,
  CompositeScoreQuintileMean,
  SubperiodBucketMeans,
  Verdict,
  VerdictBucketMean,
} from './backtesting.types';
import { VERDICT } from './backtesting.types';

const VALID_VERDICTS: readonly string[] = Object.values(VERDICT);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isVerdict(value: unknown): value is Verdict {
  return typeof value === 'string' && VALID_VERDICTS.includes(value);
}

function isNumberOrNull(value: unknown): value is number | null {
  return typeof value === 'number' || value === null;
}

function isVerdictBucketMean(value: unknown): value is VerdictBucketMean {
  if (!isRecord(value)) return false;
  return (
    isVerdict(value['verdict']) && isNumberOrNull(value['mean']) && typeof value['n'] === 'number'
  );
}

function isCompositeScoreQuintileMean(value: unknown): value is CompositeScoreQuintileMean {
  if (!isRecord(value)) return false;
  return (
    typeof value['quintile'] === 'number' &&
    isNumberOrNull(value['mean']) &&
    typeof value['n'] === 'number'
  );
}

function isSubperiodBucketMeans(value: unknown): value is SubperiodBucketMeans {
  if (!isRecord(value)) return false;
  return (
    (value['subperiod'] === 'first' || value['subperiod'] === 'second') &&
    Array.isArray(value['bucketMeans']) &&
    value['bucketMeans'].every(isVerdictBucketMean) &&
    typeof value['isMonotonic'] === 'boolean'
  );
}

function isBacktestMetricsReport(value: unknown): value is BacktestMetricsReport {
  if (!isRecord(value)) return false;
  return (
    typeof value['coverage'] === 'number' &&
    Array.isArray(value['bucketMeans']) &&
    value['bucketMeans'].every(isVerdictBucketMean) &&
    typeof value['isMonotonic'] === 'boolean' &&
    Array.isArray(value['quintileMeans']) &&
    value['quintileMeans'].every(isCompositeScoreQuintileMean) &&
    isNumberOrNull(value['topBottomSpread']) &&
    Array.isArray(value['subperiodStability']) &&
    value['subperiodStability'].every(isSubperiodBucketMeans)
  );
}

function isBacktestCoverage(value: unknown): value is BacktestCoverage {
  if (!isRecord(value)) return false;
  return (
    typeof value['total'] === 'number' &&
    typeof value['computed'] === 'number' &&
    typeof value['skipped'] === 'number'
  );
}

function isBacktestReport(value: unknown): value is BacktestReport {
  if (!isRecord(value)) return false;
  if (typeof value['engineVersion'] !== 'string') return false;
  if (!isBacktestCoverage(value['coverage'])) return false;

  const horizons = value['horizons'];
  if (!isRecord(horizons)) return false;

  return (
    isBacktestMetricsReport(horizons['fwdReturn6M']) &&
    isBacktestMetricsReport(horizons['fwdReturn12M']) &&
    isBacktestMetricsReport(horizons['fwdReturn24M'])
  );
}

/**
 * Parses `backtest-run.params` into a typed `BacktestReport`, or `null` when the payload is
 * absent or does not match the expected shape. Never throws.
 */
export function parseBacktestReport(params: unknown): BacktestReport | null {
  if (!isRecord(params)) return null;

  const report = params['report'];
  return isBacktestReport(report) ? report : null;
}
