import { formatUtcDate } from './format-utc-date';

/**
 * A `Date` stand-in whose LOCAL components deliberately disagree with its UTC
 * components, by construction and independently of the machine's timezone.
 *
 * A real `Date` cannot express this contract: when the runtime offset is 0, the
 * local getters return exactly what the UTC getters return, so no choice of
 * instant distinguishes a UTC-reading implementation from a local-reading one.
 * CI runs at UTC, so a real-`Date` assertion would give zero protection there.
 */
function dateWithDivergentLocalDay(): Date {
  return {
    getUTCFullYear: () => 2026,
    getUTCMonth: () => 7,
    getUTCDate: () => 18,
    getFullYear: () => 2025,
    getMonth: () => 0,
    getDate: () => 19,
  } as unknown as Date;
}

describe('formatUtcDate', () => {
  it('should render a UTC calendar day as DD-MM-YYYY', () => {
    expect(formatUtcDate(new Date(Date.UTC(2026, 7, 18)))).toBe('18-08-2026');
  });

  it('should zero-pad single-digit day and month', () => {
    expect(formatUtcDate(new Date(Date.UTC(2026, 0, 4)))).toBe('04-01-2026');
  });

  // The guard that holds in EVERY timezone, including UTC: a local-getters
  // implementation would render '19-01-2025' here.
  it('should read UTC components, never local ones', () => {
    expect(formatUtcDate(dateWithDivergentLocalDay())).toBe('18-08-2026');
  });

  // Real instants either side of midnight UTC. These add nothing at UTC+0, but
  // they pin the behaviour a developer actually observes on an offset machine.
  it('should keep the UTC day for a late-day instant', () => {
    expect(formatUtcDate(new Date('2026-08-18T23:30:00Z'))).toBe('18-08-2026');
  });

  it('should keep the UTC day for an early-day instant', () => {
    expect(formatUtcDate(new Date('2026-08-18T00:30:00Z'))).toBe('18-08-2026');
  });
});
