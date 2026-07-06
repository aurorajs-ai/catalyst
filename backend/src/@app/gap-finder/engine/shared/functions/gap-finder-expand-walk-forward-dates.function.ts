/**
 * Rebalance cadences the walk-forward date generator knows how to expand (design D4). Only
 * QUARTERLY is supported in v1a — the PRD only closes the default cadence, not the full domain
 * (mirrors `backtest-run.rebalance`'s own varchar-not-enum rationale).
 */
const REBALANCE_QUARTERLY = 'QUARTERLY';

/** One quarter-end `{ month, day }` pair (1-based month), in calendar order. */
const QUARTER_ENDS: ReadonlyArray<{ month: string; day: string }> = [
  { month: '03', day: '31' },
  { month: '06', day: '30' },
  { month: '09', day: '30' },
  { month: '12', day: '31' },
];

/** Thrown when `rebalance` is not a cadence this generator can expand. */
export class UnsupportedRebalanceCadenceError extends Error {
  constructor(rebalance: string) {
    super(`Unsupported rebalance cadence "${rebalance}" — only "QUARTERLY" is supported today.`);
    this.name = 'UnsupportedRebalanceCadenceError';
  }
}

/**
 * Pure walk-forward date generator (design D4, family of `gap-finder-compute-peer-group-hash`):
 * expands `[periodStart, periodEnd]` into the ISO `asOf` dates the `BacktestRunner` iterates over.
 * QUARTERLY cadence emits one `asOf` per calendar-quarter END (Mar 31 / Jun 30 / Sep 30 / Dec 31)
 * that falls INSIDE the closed interval `[periodStart, periodEnd]` — both bounds inclusive. No DI,
 * no decorators: pure string/lexicographic date comparison (ISO `yyyy-MM-dd` sorts chronologically).
 *
 * An inverted or empty range (`periodEnd < periodStart`) returns `[]` rather than throwing — the
 * caller decides whether "nothing to backtest" is itself an error. An unsupported `rebalance`
 * value throws `UnsupportedRebalanceCadenceError` instead, because that IS a caller mistake (a
 * cadence this generator cannot expand at all, not a legitimately empty period).
 */
export function gapFinderExpandWalkForwardDates(
  periodStart: string,
  periodEnd: string,
  rebalance: string,
): string[] {
  if (rebalance !== REBALANCE_QUARTERLY) {
    throw new UnsupportedRebalanceCadenceError(rebalance);
  }

  if (periodEnd < periodStart) {
    return [];
  }

  const startYear = Number(periodStart.slice(0, 4));
  const endYear = Number(periodEnd.slice(0, 4));
  const dates: string[] = [];

  for (let year = startYear; year <= endYear; year += 1) {
    for (const { month, day } of QUARTER_ENDS) {
      const candidate = `${year}-${month}-${day}`;

      if (candidate >= periodStart && candidate <= periodEnd) {
        dates.push(candidate);
      }
    }
  }

  return dates;
}
