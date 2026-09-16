import { billerFormatTime } from './biller-format-time.function';

describe('billerFormatTime', () => {
  it('formats hours, minutes and seconds from a stored ISO datetime', () => {
    expect(billerFormatTime('2025-07-10T15:05:00.000Z')).toBe('15:05:00');
  });

  it('prints the recorded clock reading verbatim, with no timezone conversion', () => {
    const originalTz = process.env.TZ;
    process.env.TZ = 'America/New_York';
    try {
      expect(billerFormatTime('2025-07-10T13:17:00.000Z')).toBe('13:17:00');
    } finally {
      process.env.TZ = originalTz;
    }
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
