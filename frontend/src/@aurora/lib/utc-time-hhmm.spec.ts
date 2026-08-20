import { utcTimeHhMm } from './utc-time-hhmm';

/**
 * A `Date` stand-in whose LOCAL time components deliberately disagree with its
 * UTC ones, by construction and independently of the machine's timezone.
 *
 * A real `Date` cannot express this: at offset 0 the local getters return
 * exactly what the UTC getters return, so no instant distinguishes a
 * UTC-reading implementation from a local-reading one. CI runs at UTC.
 */
function dateWithDivergentLocalTime(): Date {
  return {
    getUTCHours: () => 9,
    getUTCMinutes: () => 5,
    getHours: () => 21,
    getMinutes: () => 40,
  } as unknown as Date;
}

describe('utcTimeHhMm', () => {
  it('should render UTC hours and minutes as HH:mm', () => {
    expect(utcTimeHhMm(new Date(Date.UTC(2026, 7, 18, 14, 23)))).toBe('14:23');
  });

  it('should zero-pad single-digit hours and minutes', () => {
    expect(utcTimeHhMm(new Date(Date.UTC(2026, 7, 18, 4, 5)))).toBe('04:05');
  });

  it('should render midnight UTC as 00:00', () => {
    expect(utcTimeHhMm(new Date(Date.UTC(2026, 7, 18)))).toBe('00:00');
  });

  // The guard that holds in EVERY timezone, including UTC: a local-getters
  // implementation would render '21:40' here.
  it('should read UTC components, never local ones', () => {
    expect(utcTimeHhMm(dateWithDivergentLocalTime())).toBe('09:05');
  });
});
