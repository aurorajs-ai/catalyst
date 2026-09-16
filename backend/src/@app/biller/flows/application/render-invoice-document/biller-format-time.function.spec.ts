import { billerFormatTime } from './biller-format-time.function';

describe('billerFormatTime', () => {
  it('formats hours, minutes and seconds from a stored ISO datetime', () => {
    expect(billerFormatTime('2025-07-10T15:05:00.000Z')).toBe('15:05:00');
  });

  // `process.env.TZ` is NOT reassigned here: jest's node `testEnvironment` hands each test a
  // detached `process.env`, so a mid-test assignment never reaches V8's date cache and silently
  // does nothing (measured — see `test/jest-global-setup.ts`, which pins the REAL process zone,
  // Europe/Madrid, before the runtime starts, so this test already runs under a non-UTC zone).
  // 13:17 UTC reads as 15:17 in Europe/Madrid (UTC+2, July DST) — a regex slice does not care, but
  // a hidden `Date`-based reprojection into the process zone would print the wrong hour, and this
  // assertion would catch it.
  it('prints the recorded clock reading verbatim, never reprojected into the process zone', () => {
    expect(billerFormatTime('2025-07-10T13:17:00.000Z')).toBe('13:17:00');
  });

  it('throws for a value with no time component', () => {
    expect(() => billerFormatTime('2025-07-10')).toThrow();
  });

  // The DEFECT this closes: every `timestamp(mode:'string', withTimezone:true)` column (e.g.
  // `biller_transit.occurred_at`) round-trips through Postgres as a SPACE-separated string, never
  // as ISO with a `T` — drizzle installs a noop parser for that mode. The old regex only matched
  // `T`, so it threw on every real database value.
  it('formats the database shape — a space, not a T, with a timezone offset', () => {
    expect(billerFormatTime('2025-07-10 15:05:00+00')).toBe('15:05:00');
  });

  it('throws with a clear message for a genuinely unparseable value, rather than returning garbage', () => {
    expect(() => billerFormatTime('not-a-datetime')).toThrow(/is not a datetime/);
  });
});
