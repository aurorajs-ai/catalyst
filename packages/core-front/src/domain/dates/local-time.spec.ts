import { localTimeHhMm, localTimeHhMmSs } from './local-time';

/**
 * A `Date` stand-in whose LOCAL components deliberately disagree with its UTC
 * ones, by construction and independently of the machine's timezone.
 *
 * A real `Date` cannot express this: at offset 0 the local getters return
 * exactly what the UTC getters return, so no instant distinguishes a
 * local-reading implementation from a UTC-reading one. CI runs at UTC.
 */
function dateWithDivergentUtcTime(): Date {
  return {
    getHours: () => 16,
    getMinutes: () => 23,
    getSeconds: () => 45,
    getUTCHours: () => 9,
    getUTCMinutes: () => 5,
    getUTCSeconds: () => 1,
  } as unknown as Date;
}

describe('localTimeHhMm', () => {
  it('renders the local wall-clock time as HH:mm', () => {
    expect(localTimeHhMm(new Date(2026, 7, 18, 14, 23, 45))).toBe('14:23');
  });

  it('zero-pads single-digit hours and minutes', () => {
    expect(localTimeHhMm(new Date(2026, 7, 18, 4, 5, 0))).toBe('04:05');
  });

  it('renders local midnight as 00:00', () => {
    expect(localTimeHhMm(new Date(2026, 7, 18, 0, 0, 0))).toBe('00:00');
  });

  // The guard that holds in EVERY timezone, including UTC: a UTC-getters
  // implementation would render '09:05' here.
  it('reads local components, never UTC ones', () => {
    expect(localTimeHhMm(dateWithDivergentUtcTime())).toBe('16:23');
  });
});

describe('localTimeHhMmSs', () => {
  it('renders the local wall-clock time as HH:mm:ss', () => {
    expect(localTimeHhMmSs(new Date(2026, 7, 18, 14, 23, 45))).toBe('14:23:45');
  });

  it('zero-pads every component', () => {
    expect(localTimeHhMmSs(new Date(2026, 7, 18, 4, 5, 6))).toBe('04:05:06');
  });

  it('reads local components, never UTC ones', () => {
    expect(localTimeHhMmSs(dateWithDivergentUtcTime())).toBe('16:23:45');
  });
});
