import { BacktestMetricsReport } from '@app/gap-finder/engine/domain/calculators/backtest-metrics';

/** Transport-agnostic input of the walk-forward run (design D1-D3). */
export interface RunBacktestRequest {
  /** Target tickers backtested AS TARGETS — each resolves its own peer group via the assembler. */
  tickers: string[];
  /** Free-text description persisted on `backtest-run.universe` (schema convention). */
  universe: string;
  /** ISO date (yyyy-MM-dd) — inclusive start of the walk-forward window. */
  periodStart: string;
  /** ISO date (yyyy-MM-dd) — inclusive end of the walk-forward window. */
  periodEnd: string;
  /** Defaults to `QUARTERLY` — the only cadence `gapFinderExpandWalkForwardDates` supports today. */
  rebalance?: string;
  /** Extra reproducibility parameters merged into `backtest-run.params` alongside the report (D7). */
  params?: Record<string, unknown> | null;
}

export interface BacktestCoverage {
  total: number;
  computed: number;
  skipped: number;
}

/**
 * The persisted/returned report (design D7): one `computeBacktestMetrics` result PER horizon
 * (6/12/24 months) — the pure calculator is horizon-agnostic, so the runner calls it three times,
 * mapping the same written rows through a different `fwdReturn*` field each time. Scoped to a
 * single `engineVersion` (FR-34): comparability across runs of different versions is out of scope.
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

export type BacktestRunStatus = 'DONE' | 'FAILED';

export interface RunBacktestResponse {
  backtestRunId: string;
  status: BacktestRunStatus;
  report: BacktestReport | null;
  error?: string;
}
