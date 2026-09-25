/**
 * Tests for the relative-period resolver (design D8, tasks.md 3.1).
 *
 * Exact dates and expectations are lifted from
 * `openspec/changes/add-report-driven-dashboard-widgets/specs/report-widgets/spec.md`
 * ("Relative periods resolve at every execution in the user's timezone").
 *
 * Frontend specs carry no `@types/node` — the local `process` shape mirrors the
 * one already used in `report-date-range.spec.ts` for the same TZ-pin technique.
 */
import { describe, expect, it } from 'vitest';
import { previousPeriod, resolvePreviousPeriod, resolveRelativePeriod } from './relative-period';

declare const process: { env: Record<string, string | undefined> };

describe('resolveRelativePeriod — rolling', () => {
  it('rolling last 7 days ends at now and starts 7 calendar days earlier', () => {
    const now = new Date(2026, 8, 23, 15, 0, 0); // Wed 2026-09-23 15:00 local
    const result = resolveRelativePeriod({ mode: 'rolling', amount: 7, unit: 'day' }, now);

    expect(result.to).toBe(now.toISOString());
    expect(result.from).toBe(new Date(2026, 8, 16, 15, 0, 0).toISOString());
  });

  it('rolling weeks subtract amount * 7 days', () => {
    const now = new Date(2026, 8, 23, 15, 0, 0);
    const result = resolveRelativePeriod({ mode: 'rolling', amount: 2, unit: 'week' }, now);

    // 2 weeks = 14 days back.
    expect(result.from).toBe(new Date(2026, 8, 9, 15, 0, 0).toISOString());
    expect(result.to).toBe(now.toISOString());
  });

  it("rolling months clamp the day to the target month's last day instead of overflowing", () => {
    // March 31 minus 1 month: a naive `new Date(y, m-1, 31)` would overflow February
    // into March (2026 is not a leap year, so Feb has 28 days). The resolver must
    // clamp to Feb 28 instead, same convention as `reportDateRange`.
    const now = new Date(2026, 2, 31, 9, 0, 0); // 2026-03-31 09:00
    const result = resolveRelativePeriod({ mode: 'rolling', amount: 1, unit: 'month' }, now);

    expect(result.from).toBe(new Date(2026, 1, 28, 9, 0, 0).toISOString());
    expect(result.to).toBe(now.toISOString());
  });

  it('rolling quarters subtract amount * 3 months', () => {
    const now = new Date(2026, 9, 15, 12, 0, 0); // 2026-10-15
    const result = resolveRelativePeriod({ mode: 'rolling', amount: 1, unit: 'quarter' }, now);

    expect(result.from).toBe(new Date(2026, 6, 15, 12, 0, 0).toISOString());
    expect(result.to).toBe(now.toISOString());
  });

  it("rolling quarters clamp the day to the target month's last day instead of overflowing", () => {
    // May 31 minus 1 quarter (3 months) lands on February, which has fewer days.
    const now = new Date(2026, 4, 31, 12, 0, 0); // 2026-05-31 12:00
    const result = resolveRelativePeriod({ mode: 'rolling', amount: 1, unit: 'quarter' }, now);

    expect(result.from).toBe(new Date(2026, 1, 28, 12, 0, 0).toISOString());
    expect(result.to).toBe(now.toISOString());
  });

  it('rolling years clamp Feb 29 to Feb 28 when the target year is not a leap year', () => {
    const now = new Date(2028, 1, 29, 8, 0, 0); // 2028-02-29 (leap year)
    const result = resolveRelativePeriod({ mode: 'rolling', amount: 1, unit: 'year' }, now);

    // 2027 is not a leap year: Feb 29 clamps to Feb 28 instead of overflowing into March.
    expect(result.from).toBe(new Date(2027, 1, 28, 8, 0, 0).toISOString());
    expect(result.to).toBe(now.toISOString());
  });
});

describe('resolveRelativePeriod — calendar, offset 0 (current unit to date)', () => {
  it('current week to date starts on Monday', () => {
    const now = new Date(2026, 8, 23, 15, 0, 0); // Wed 2026-09-23 15:00 local
    const result = resolveRelativePeriod({ mode: 'calendar', unit: 'week', offset: 0 }, now);

    expect(result.from).toBe(new Date(2026, 8, 21, 0, 0, 0).toISOString()); // Monday
    expect(result.to).toBe(now.toISOString());
  });

  // Item 4c (SPEC CONFORMITY): the ONLY prior week-start coverage used a Wednesday `now`.
  // `getDay()` returns 0 for Sunday, and `startOfWeek`'s `(getDay() + 6) % 7` offset must
  // still land on the MONDAY OF THE SAME WEEK (the 21st) — not on the Sunday itself (an
  // off-by-zero that would treat Sunday as its own week start) and not on the FOLLOWING
  // Monday (an off-by-one in the other direction).
  it('a Sunday "now" resolves the current week to the Monday of the SAME week (not next Monday)', () => {
    const now = new Date(2026, 8, 27, 10, 0, 0); // Sun 2026-09-27 10:00 local
    const result = resolveRelativePeriod({ mode: 'calendar', unit: 'week', offset: 0 }, now);

    expect(result.from).toBe(new Date(2026, 8, 21, 0, 0, 0).toISOString()); // Monday the 21st
    expect(result.to).toBe(now.toISOString());
  });

  it('current day to date starts at local midnight', () => {
    const now = new Date(2026, 8, 23, 15, 0, 0);
    const result = resolveRelativePeriod({ mode: 'calendar', unit: 'day', offset: 0 }, now);

    expect(result.from).toBe(new Date(2026, 8, 23, 0, 0, 0).toISOString());
    expect(result.to).toBe(now.toISOString());
  });

  it('current month to date starts on the 1st', () => {
    const now = new Date(2026, 8, 23, 15, 0, 0);
    const result = resolveRelativePeriod({ mode: 'calendar', unit: 'month', offset: 0 }, now);

    expect(result.from).toBe(new Date(2026, 8, 1, 0, 0, 0).toISOString());
    expect(result.to).toBe(now.toISOString());
  });

  it('current quarter to date starts at the quarter boundary (Jul 1)', () => {
    const now = new Date(2026, 8, 23, 15, 0, 0); // September -> Q3 (Jul/Aug/Sep)
    const result = resolveRelativePeriod({ mode: 'calendar', unit: 'quarter', offset: 0 }, now);

    expect(result.from).toBe(new Date(2026, 6, 1, 0, 0, 0).toISOString());
    expect(result.to).toBe(now.toISOString());
  });

  it('current year to date starts on Jan 1', () => {
    const now = new Date(2026, 8, 23, 15, 0, 0);
    const result = resolveRelativePeriod({ mode: 'calendar', unit: 'year', offset: 0 }, now);

    expect(result.from).toBe(new Date(2026, 0, 1, 0, 0, 0).toISOString());
    expect(result.to).toBe(now.toISOString());
  });
});

describe('resolveRelativePeriod — calendar, offset -1 (whole previous unit)', () => {
  it('previous complete month', () => {
    const now = new Date(2026, 8, 23); // 2026-09-23
    const result = resolveRelativePeriod({ mode: 'calendar', unit: 'month', offset: -1 }, now);

    expect(result.from).toBe(new Date(2026, 7, 1, 0, 0, 0).toISOString());
    expect(result.to).toBe(new Date(2026, 8, 1, 0, 0, 0).toISOString());
  });

  it('previous complete quarter across a year boundary', () => {
    const now = new Date(2027, 1, 10); // 2027-02-10 -> current quarter is Jan-Mar 2027
    const result = resolveRelativePeriod({ mode: 'calendar', unit: 'quarter', offset: -1 }, now);

    expect(result.from).toBe(new Date(2026, 9, 1, 0, 0, 0).toISOString()); // 2026-10-01
    expect(result.to).toBe(new Date(2027, 0, 1, 0, 0, 0).toISOString()); // 2027-01-01
  });

  it('previous complete week starts the Monday before the current week', () => {
    const now = new Date(2026, 8, 23, 15, 0, 0); // Wed 2026-09-23
    const result = resolveRelativePeriod({ mode: 'calendar', unit: 'week', offset: -1 }, now);

    expect(result.from).toBe(new Date(2026, 8, 14, 0, 0, 0).toISOString()); // Monday 2026-09-14
    expect(result.to).toBe(new Date(2026, 8, 21, 0, 0, 0).toISOString()); // Monday 2026-09-21
  });

  it('previous complete year', () => {
    const now = new Date(2027, 1, 10);
    const result = resolveRelativePeriod({ mode: 'calendar', unit: 'year', offset: -1 }, now);

    expect(result.from).toBe(new Date(2026, 0, 1, 0, 0, 0).toISOString());
    expect(result.to).toBe(new Date(2027, 0, 1, 0, 0, 0).toISOString());
  });

  it('previous complete day', () => {
    const now = new Date(2026, 8, 23, 15, 0, 0);
    const result = resolveRelativePeriod({ mode: 'calendar', unit: 'day', offset: -1 }, now);

    expect(result.from).toBe(new Date(2026, 8, 22, 0, 0, 0).toISOString());
    expect(result.to).toBe(new Date(2026, 8, 23, 0, 0, 0).toISOString());
  });
});

describe('resolveRelativePeriod — resolved again on refresh', () => {
  it('the same rolling period resolved an hour later ends at the new instant', () => {
    const first = new Date(2026, 8, 23, 15, 0, 0);
    const later = new Date(2026, 8, 23, 16, 0, 0);
    const period = { mode: 'rolling', amount: 7, unit: 'day' } as const;

    const firstResult = resolveRelativePeriod(period, first);
    const laterResult = resolveRelativePeriod(period, later);

    expect(laterResult.to).not.toBe(firstResult.to);
    expect(laterResult.to).toBe(later.toISOString());
  });
});

describe('resolveRelativePeriod — DST (Europe/Madrid spring-forward)', () => {
  // Spain moves clocks from 02:00 to 03:00 on the last Sunday of March — 2026-03-29
  // (verified: `TZ=Europe/Madrid node -e "new Date(2026,2,29,1,30,0).toString()"` prints
  // CEST already, so the transition sits strictly between 01:30 and the next day's 01:30).
  // Calendar arithmetic built on `new Date(y, m, d, h, mi)` (local wall-clock fields, like
  // `reportDateRange`) must preserve the WALL-CLOCK hour across that jump even though only
  // 23 real hours elapse that night — a fixed-24h-in-milliseconds subtraction would instead
  // land on 00:30 local, one hour off wall clock. Pinning TZ here (same technique as
  // `report-date-range.spec.ts`) makes this test meaningful regardless of the runner's own
  // timezone (which is UTC — a plain UTC run would prove nothing, since UTC has no DST).
  it('rolling 1 day across the spring-forward transition keeps the same local wall-clock hour', () => {
    const originalTz = process.env['TZ'];
    process.env['TZ'] = 'Europe/Madrid';
    try {
      const now = new Date(2026, 2, 30, 1, 30, 0); // 2026-03-30 01:30 local (CEST, after the jump)
      const result = resolveRelativePeriod({ mode: 'rolling', amount: 1, unit: 'day' }, now);

      // Local wall-clock arithmetic: 2026-03-29 01:30 local (CET, before the jump) —
      // same wall-clock hour as `now`, despite only 23 real hours having elapsed.
      expect(result.from).toBe(new Date(2026, 2, 29, 1, 30, 0).toISOString());
      expect(result.to).toBe(now.toISOString());
      // Exactly 23h elapsed in real time (not 24h) — proves the offset shifted mid-window;
      // a fixed-ms implementation would have produced exactly 24h here.
      const elapsedMs = new Date(result.to).getTime() - new Date(result.from).getTime();
      expect(elapsedMs).toBe(23 * 60 * 60 * 1000);
    } finally {
      if (originalTz === undefined) delete process.env['TZ'];
      else process.env['TZ'] = originalTz;
    }
  });
});

describe('previousPeriod — calendar shifts offset one more step back', () => {
  it('offset -1 becomes offset -2', () => {
    const result = previousPeriod({ mode: 'calendar', unit: 'month', offset: -1 });
    expect(result).toEqual({ mode: 'calendar', unit: 'month', offset: -2 });
  });

  it('offset 0 becomes offset -1', () => {
    const result = previousPeriod({ mode: 'calendar', unit: 'week', offset: 0 });
    expect(result).toEqual({ mode: 'calendar', unit: 'week', offset: -1 });
  });

  it('a rolling period is returned unchanged (its "previous" shift is expressed by re-anchoring, not by its shape)', () => {
    const period = { mode: 'rolling', amount: 30, unit: 'day' } as const;
    expect(previousPeriod(period)).toEqual(period);
  });
});

describe('resolvePreviousPeriod — the shifted comparison window (spec: Value widget comparison)', () => {
  it('rolling: the previous window is the same length immediately before the primary window', () => {
    const now = new Date(2026, 8, 23, 15, 0, 0);
    const period = { mode: 'rolling', amount: 30, unit: 'day' } as const;

    const primary = resolveRelativePeriod(period, now);
    const previous = resolvePreviousPeriod(period, now);

    // [from-30d, from) immediately precedes [from, to).
    expect(previous.to).toBe(primary.from);
    expect(previous.from).toBe(new Date(2026, 6, 25, 15, 0, 0).toISOString());
  });

  it('calendar offset -1: the second execution uses offset -2, resolved against the same "now"', () => {
    const now = new Date(2026, 8, 23); // current quarter Jul-Sep
    const period = { mode: 'calendar', unit: 'month', offset: -1 } as const;

    const primary = resolveRelativePeriod(period, now); // Aug 1 -> Sep 1
    const previous = resolvePreviousPeriod(period, now);

    expect(primary.from).toBe(new Date(2026, 7, 1).toISOString());
    expect(primary.to).toBe(new Date(2026, 8, 1).toISOString());
    // Previous complete month before August is July.
    expect(previous.from).toBe(new Date(2026, 6, 1).toISOString());
    expect(previous.to).toBe(new Date(2026, 7, 1).toISOString());
  });

  it('rolling months at a month-end anchor: the previous window immediately precedes the clamped primary window', () => {
    // Primary: 2026-03-31 minus 1 month clamps to 2026-02-28 (Feb has no 31st).
    // The previous window must re-anchor at that CLAMPED instant, not at a naive
    // "one more month back from now" — otherwise it would not immediately
    // precede the primary window ([previous.to] would not equal [primary.from]).
    const now = new Date(2026, 2, 31, 9, 0, 0); // 2026-03-31 09:00 local
    const period = { mode: 'rolling', amount: 1, unit: 'month' } as const;

    const primary = resolveRelativePeriod(period, now);
    const previous = resolvePreviousPeriod(period, now);

    expect(primary.from).toBe(new Date(2026, 1, 28, 9, 0, 0).toISOString()); // 2026-02-28 09:00
    expect(previous.to).toBe(primary.from);
    expect(previous.from).toBe(new Date(2026, 0, 28, 9, 0, 0).toISOString()); // 2026-01-28 09:00
  });
});
