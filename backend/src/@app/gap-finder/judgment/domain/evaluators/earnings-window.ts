/**
 * Alert window (design D3) — a constant, not a `tools`/key-value runtime config: HR-MODES-001
 * (solution mode) rules out generalizing a config surface nobody asked to operate at runtime.
 */
export const EARNINGS_ALERT_WINDOW_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Pure evaluator (design D3) — `true` when `nextEarnings` falls within `[today, today+windowDays]`
 * (inclusive both ends). A PAST earnings date is never "near" (the surveillance signal only makes
 * sense for an UPCOMING report). Both dates are normalized to UTC midnight so the result is a
 * clean integer day count, independent of the time-of-day the evaluator runs at.
 */
export function isEarningsNear(
  nextEarnings: string | null | undefined,
  today: Date,
  windowDays: number = EARNINGS_ALERT_WINDOW_DAYS,
): boolean {
  if (!nextEarnings) {
    return false;
  }

  const earningsMs = Date.parse(`${nextEarnings.slice(0, 10)}T00:00:00.000Z`);
  const todayMs = Date.parse(`${today.toISOString().slice(0, 10)}T00:00:00.000Z`);
  const diffDays = Math.round((earningsMs - todayMs) / DAY_MS);

  return diffDays >= 0 && diffDays <= windowDays;
}
