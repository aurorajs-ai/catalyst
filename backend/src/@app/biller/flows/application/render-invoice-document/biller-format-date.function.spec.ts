import { billerFormatDate } from './biller-format-date.function';

describe('billerFormatDate', () => {
  it('formats a stored YYYY-MM-DD date as dd/mm/aaaa', () => {
    expect(billerFormatDate('2025-07-31')).toBe('31/07/2025');
  });

  it('formats the date portion of a full ISO datetime the same way', () => {
    expect(billerFormatDate('2025-07-10T15:05:00.000Z')).toBe('10/07/2025');
  });

  // `process.env.TZ` is NOT reassigned here: jest's node `testEnvironment` hands each test a
  // detached `process.env`, so a mid-test assignment never reaches V8's date cache and silently
  // does nothing (measured — see `test/jest-global-setup.ts`, which pins the REAL process zone,
  // Europe/Madrid, before the runtime starts, so this test already runs under a non-UTC zone).
  // 23:30 UTC on Jan 1st crosses into Jan 2nd at 00:30 in Europe/Madrid (UTC+1, no DST in
  // January) — a regex slice does not care, but a hidden `Date`-based reprojection into the
  // process zone would roll the DAY over, and this assertion would catch it.
  it('never varies with the server or caller locale (no Date/Intl locale conversion)', () => {
    expect(billerFormatDate('2025-01-01T23:30:00.000Z')).toBe('01/01/2025');
  });

  // The DEFECT this closes alongside billerFormatTime: the database shape (a space, a timezone
  // offset) — this one survived only by accident, because slicing the first 10 characters works
  // for either separator. Asserted explicitly so a future change to the slicing can't regress it
  // silently.
  it('formats the database shape — a space and a timezone offset, not ISO', () => {
    expect(billerFormatDate('2025-07-31 00:00:00+00')).toBe('31/07/2025');
  });

  it('throws with a clear message for a value that does not start with a date, rather than slicing garbage', () => {
    expect(() => billerFormatDate('not-a-date')).toThrow(/does not start with/);
  });
});
