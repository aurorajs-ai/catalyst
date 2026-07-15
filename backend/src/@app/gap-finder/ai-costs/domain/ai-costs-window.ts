/**
 * Month-window helpers for `gapFinderAiCosts` (design D2, add-gap-finder-ai-costs-view). Every
 * boundary here is the SAME UTC month-start instant `BudgetCheckService.computeMonthToDate` uses
 * (`Date.UTC(y, m, 1)`) — the current-month bucket of the stacked-bars chart MUST agree to the
 * cent with the "gasto del mes" stat and the hard cap, or the view would lie about its own numbers.
 */

/** Constant window (solution mode, design D2) — 6 months of trend, no key-value knob. */
export const AI_COSTS_MONTHS_WINDOW = 6;

/** The UTC month-start ISO instant containing `date` — identical boundary to `BudgetCheckService`. */
export function monthStartIso(date: Date): string {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)).toISOString();
}

/** Shifts a month-start ISO instant by `delta` months (may be negative), rolling over years. */
export function shiftMonths(monthStart: string, delta: number): string {
  const d = new Date(monthStart);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + delta, 1)).toISOString();
}

/**
 * `monthsWindow` ascending UTC month-start instants, the LAST one being the current month
 * (containing `now`). Used both to bound the `ai_usage` read (`months[0]` is the `gte` cutoff) and
 * to fill every bucket of the stacked-bars chart, including months with zero rows (design D2 — a
 * real `0`, never a gap).
 */
export function buildMonthWindow(now: Date, monthsWindow: number): string[] {
  const currentMonthStart = monthStartIso(now);
  const months: string[] = [];

  for (let i = monthsWindow - 1; i >= 0; i--) {
    months.push(shiftMonths(currentMonthStart, -i));
  }

  return months;
}

/**
 * Keeps only rows whose `calledAt` falls in the half-open `[monthStart, nextMonthStart)` window —
 * the SAME boundary `BudgetCheckService.computeMonthToDate` uses for the current month.
 */
export function rowsInMonth<T extends { calledAt: string }>(
  rows: readonly T[],
  monthStart: string,
): T[] {
  const monthStartMs = new Date(monthStart).getTime();
  const nextMonthStartMs = new Date(shiftMonths(monthStart, 1)).getTime();

  return rows.filter((row) => {
    const calledAtMs = new Date(row.calledAt).getTime();
    return calledAtMs >= monthStartMs && calledAtMs < nextMonthStartMs;
  });
}
