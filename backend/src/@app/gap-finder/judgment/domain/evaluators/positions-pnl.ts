import { ExitReason } from '../judgment.types';
import { roundToScale } from './round-to-scale';
import { toFiniteNumber } from './to-finite-number';

const EXIT_REASONS: ExitReason[] = [
  'THESIS_FULFILLED',
  'KILL_CRITERION',
  'STOP',
  'BETTER_OPPORTUNITY',
  'MISTAKE_ADMITTED',
  'LIQUIDITY_NEED',
];

export interface PositionsPnlOverall {
  meanRealizedPnlPct: number | null;
  n: number;
  /** Always `null` — no TR-index benchmark source exists (design D3/D5, out of scope this V6). */
  alphaVsSectorPct: null;
  alphaVsMarketPct: null;
}

export interface PositionsPnlBucket {
  exitReason: ExitReason;
  meanRealizedPnlPct: number | null;
  n: number;
}

export interface PositionsPnlResult {
  overall: PositionsPnlOverall;
  byExitReason: PositionsPnlBucket[];
}

interface ClosedPositionInput {
  exitReason: ExitReason | null;
  realizedPnl: unknown;
  realizedPnlPct: unknown;
}

function meanOf(positions: ClosedPositionInput[]): number | null {
  const pcts = positions
    .map((p) => toFiniteNumber(p.realizedPnlPct))
    .filter((v): v is number => v !== null);

  if (pcts.length === 0) return null;

  return roundToScale(pcts.reduce((sum, v) => sum + v, 0) / pcts.length, 4);
}

/**
 * P/L y alfa de posiciones cerradas (design D5): overall mean `realizedPnlPct` (feeds the
 * pnl-alpha-card single stat) plus a breakdown by ALL 6 `exitReason` buckets. Alpha vs
 * sector/market is ALWAYS `null` — no TR-index benchmark source exists yet (out of scope, design
 * D3). `realizedPnl`/`realizedPnlPct` are normalized with `toFiniteNumber` (Drizzle `numeric`
 * arrives as a string).
 */
export function computePositionsPnl(closedPositions: ClosedPositionInput[]): PositionsPnlResult {
  const overall: PositionsPnlOverall = {
    meanRealizedPnlPct: meanOf(closedPositions),
    n: closedPositions.length,
    alphaVsSectorPct: null,
    alphaVsMarketPct: null,
  };

  const byExitReason = EXIT_REASONS.map((exitReason) => {
    const bucket = closedPositions.filter((p) => p.exitReason === exitReason);
    return {
      exitReason,
      meanRealizedPnlPct: meanOf(bucket),
      n: bucket.length,
    };
  });

  return { overall, byExitReason };
}
