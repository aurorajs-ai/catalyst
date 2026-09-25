/**
 * Pure resolver for report-widget relative periods (design D8).
 *
 * A relative period is never stored resolved: it is resolved again at every
 * execution against the current instant, in the user's own timezone. Local-time
 * arithmetic is built on `new Date(year, monthIndex, day, ...)` — the same
 * convention as `reportDateRange` (`@aurora/modules/report-viewer`) — so month
 * lengths, year length and DST transitions are handled by the platform, not by
 * fixed-millisecond math.
 *
 * No Angular imports — unit-testable without the JIT compiler.
 */

export type PeriodUnit = 'day' | 'week' | 'month' | 'quarter' | 'year';

/** The last `amount` units up to now. */
export interface RollingPeriod {
  mode: 'rolling';
  /** Integer >= 1. */
  amount: number;
  unit: PeriodUnit;
}

/**
 * `offset: 0` is the current unit, from its local start to now.
 * `offset: -1` is the whole previous complete unit.
 * A resolved config's `filters` only ever carries 0 or -1 (validated structurally,
 * see `report-widget-config.validators.ts`); `previousPeriod`/`resolvePreviousPeriod`
 * step further back (-2, -3, …) as an internal, never-persisted comparison value.
 */
export interface CalendarPeriod {
  mode: 'calendar';
  unit: PeriodUnit;
  offset: number;
}

export type RelativePeriod = RollingPeriod | CalendarPeriod;

/** Half-open `[from, to)` instants, ISO-8601, ready for a `within` filter. */
export interface ResolvedPeriod {
  from: string;
  to: string;
}

function subtractCalendarUnits(date: Date, amount: number, unit: PeriodUnit): Date {
  const h = date.getHours();
  const mi = date.getMinutes();
  const s = date.getSeconds();
  const ms = date.getMilliseconds();

  switch (unit) {
    case 'day':
      return new Date(date.getFullYear(), date.getMonth(), date.getDate() - amount, h, mi, s, ms);
    case 'week':
      return new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate() - amount * 7,
        h,
        mi,
        s,
        ms,
      );
    case 'month':
      return subtractMonthsClamped(date, amount, h, mi, s, ms);
    case 'quarter':
      return subtractMonthsClamped(date, amount * 3, h, mi, s, ms);
    case 'year': {
      const targetYear = date.getFullYear() - amount;
      const day = clampDayToMonth(targetYear, date.getMonth(), date.getDate());
      return new Date(targetYear, date.getMonth(), day, h, mi, s, ms);
    }
  }
}

/** Number of days in `year`/`monthIndex` (0-based month). */
function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** `day` clamped to the last valid day of `year`/`monthIndex`. */
function clampDayToMonth(year: number, monthIndex: number, day: number): number {
  return Math.min(day, daysInMonth(year, monthIndex));
}

/**
 * Subtracts `months` whole calendar months from `date`, clamping the day to the
 * target month's last day instead of overflowing into the following month
 * (e.g. 2026-03-31 minus 1 month lands on 2026-02-28, not 2026-03-03).
 */
function subtractMonthsClamped(
  date: Date,
  months: number,
  h: number,
  mi: number,
  s: number,
  ms: number,
): Date {
  const targetMonthStart = new Date(date.getFullYear(), date.getMonth() - months, 1);
  const day = clampDayToMonth(
    targetMonthStart.getFullYear(),
    targetMonthStart.getMonth(),
    date.getDate(),
  );
  return new Date(targetMonthStart.getFullYear(), targetMonthStart.getMonth(), day, h, mi, s, ms);
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfWeek(date: Date): Date {
  // getDay(): 0 = Sunday .. 6 = Saturday. Weeks start on Monday (spec requirement).
  const daysSinceMonday = (date.getDay() + 6) % 7;
  return startOfDay(
    new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysSinceMonday),
  );
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfQuarter(date: Date): Date {
  const quarterStartMonth = Math.floor(date.getMonth() / 3) * 3;
  return new Date(date.getFullYear(), quarterStartMonth, 1);
}

function startOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 0, 1);
}

function startOfUnit(date: Date, unit: PeriodUnit): Date {
  switch (unit) {
    case 'day':
      return startOfDay(date);
    case 'week':
      return startOfWeek(date);
    case 'month':
      return startOfMonth(date);
    case 'quarter':
      return startOfQuarter(date);
    case 'year':
      return startOfYear(date);
  }
}

/** Moves a unit-start instant `steps` whole units forward (negative = backward). */
function shiftUnitStart(unitStart: Date, unit: PeriodUnit, steps: number): Date {
  switch (unit) {
    case 'day':
      return new Date(unitStart.getFullYear(), unitStart.getMonth(), unitStart.getDate() + steps);
    case 'week':
      return new Date(
        unitStart.getFullYear(),
        unitStart.getMonth(),
        unitStart.getDate() + steps * 7,
      );
    case 'month':
      return new Date(unitStart.getFullYear(), unitStart.getMonth() + steps, 1);
    case 'quarter':
      return new Date(unitStart.getFullYear(), unitStart.getMonth() + steps * 3, 1);
    case 'year':
      return new Date(unitStart.getFullYear() + steps, 0, 1);
  }
}

/**
 * Resolves a relative period into an absolute half-open interval, computed in
 * local time against `now`. Pure function of `(period, now)` — never reads the
 * real clock itself (spec: "the resolution MUST be a pure function of the
 * period and the current instant").
 */
export function resolveRelativePeriod(period: RelativePeriod, now: Date): ResolvedPeriod {
  if (period.mode === 'rolling') {
    const from = subtractCalendarUnits(now, period.amount, period.unit);
    return { from: from.toISOString(), to: now.toISOString() };
  }

  const currentUnitStart = startOfUnit(now, period.unit);
  const from = shiftUnitStart(currentUnitStart, period.unit, period.offset);
  const to =
    period.offset === 0 ? now : shiftUnitStart(currentUnitStart, period.unit, period.offset + 1);

  return { from: from.toISOString(), to: to.toISOString() };
}

/**
 * The period value for the comparison execution, shifted one step further back
 * (design D8): a calendar period decrements `offset`; a rolling period keeps its
 * shape unchanged — its "previous" window is not a different rolling period, it is
 * the SAME period resolved with a different anchor instant (see `resolvePreviousPeriod`).
 */
export function previousPeriod(period: RelativePeriod): RelativePeriod {
  if (period.mode === 'calendar') {
    return { mode: 'calendar', unit: period.unit, offset: period.offset - 1 };
  }
  return period;
}

/**
 * Resolves the comparison window for the Value widget's previous-period delta
 * (spec: "Report widgets" — "Value widget shows one row and an optional
 * previous-period delta"). Composes `previousPeriod` with the correct anchor per
 * mode, so a caller never has to reason about the rolling-vs-calendar anchor
 * difference itself:
 *   - rolling: the same length immediately before the primary window
 *     (`[from - N, from)`) — resolved by re-anchoring the SAME period at the
 *     primary window's own `from` instant instead of `now`.
 *   - calendar: `offset - 1`, resolved against the SAME `now` (offset alone
 *     decides which unit is targeted; the current instant is unaffected).
 */
export function resolvePreviousPeriod(period: RelativePeriod, now: Date): ResolvedPeriod {
  if (period.mode === 'rolling') {
    const primary = resolveRelativePeriod(period, now);
    return resolveRelativePeriod(period, new Date(primary.from));
  }
  return resolveRelativePeriod(previousPeriod(period), now);
}
