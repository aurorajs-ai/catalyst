import { EARNINGS_ALERT_WINDOW_DAYS, isEarningsNear } from './earnings-window';

function isoDateDaysFromNow(days: number): string {
  const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');
  return new Date(today.getTime() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

describe('isEarningsNear', () => {
  it('is near when earnings fall inside the 7-day window', () => {
    expect(isEarningsNear(isoDateDaysFromNow(3), new Date())).toBe(true);
  });

  it('is near at the exact boundary (7 days)', () => {
    expect(isEarningsNear(isoDateDaysFromNow(EARNINGS_ALERT_WINDOW_DAYS), new Date())).toBe(true);
  });

  it('is NOT near just outside the window (8 days)', () => {
    expect(isEarningsNear(isoDateDaysFromNow(EARNINGS_ALERT_WINDOW_DAYS + 1), new Date())).toBe(
      false,
    );
  });

  it('is NOT near for a past earnings date', () => {
    expect(isEarningsNear(isoDateDaysFromNow(-3), new Date())).toBe(false);
  });

  it('is near for today (0 days)', () => {
    expect(isEarningsNear(isoDateDaysFromNow(0), new Date())).toBe(true);
  });

  it('returns false when nextEarnings is null', () => {
    expect(isEarningsNear(null, new Date())).toBe(false);
  });

  it('returns false when nextEarnings is undefined', () => {
    expect(isEarningsNear(undefined, new Date())).toBe(false);
  });
});
