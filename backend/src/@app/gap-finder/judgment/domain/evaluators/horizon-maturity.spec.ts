import { computeHorizonMaturity, SHADOW_REVIEW_TOLERANCE_DAYS } from './horizon-maturity';

describe('computeHorizonMaturity', () => {
  it('asserts the tolerance window constant driving the boundary is 14 days', () => {
    expect(SHADOW_REVIEW_TOLERANCE_DAYS).toBe(14);
  });

  it('is NOT_YET_REACHED the day before the horizon matures', () => {
    // createdAt 2026-01-10 + 6 months -> matures 2026-07-10
    const result = computeHorizonMaturity('2026-01-10', 6, new Date('2026-07-09T00:00:00.000Z'));
    expect(result.status).toBe('NOT_YET_REACHED');
    expect(result.maturityDate.toISOString().slice(0, 10)).toBe('2026-07-10');
  });

  it('is IN_WINDOW exactly on the maturity date', () => {
    const result = computeHorizonMaturity('2026-01-10', 6, new Date('2026-07-10T00:00:00.000Z'));
    expect(result.status).toBe('IN_WINDOW');
  });

  it('is IN_WINDOW at the tolerance boundary (maturity + 14 days)', () => {
    const result = computeHorizonMaturity('2026-01-10', 6, new Date('2026-07-24T00:00:00.000Z'));
    expect(result.status).toBe('IN_WINDOW');
  });

  it('is MISSED one day past the tolerance boundary (maturity + 15 days)', () => {
    const result = computeHorizonMaturity('2026-01-10', 6, new Date('2026-07-25T00:00:00.000Z'));
    expect(result.status).toBe('MISSED');
  });

  it('is MISSED permanently for a horizon far in the past (pre-cron decision)', () => {
    const result = computeHorizonMaturity('2020-01-10', 6, new Date('2026-07-10T00:00:00.000Z'));
    expect(result.status).toBe('MISSED');
  });

  it('computes the 12-month and 24-month maturity dates from the same anchor', () => {
    expect(
      computeHorizonMaturity('2026-01-10', 12, new Date('2027-01-10'))
        .maturityDate.toISOString()
        .slice(0, 10),
    ).toBe('2027-01-10');
    expect(
      computeHorizonMaturity('2026-01-10', 24, new Date('2028-01-10'))
        .maturityDate.toISOString()
        .slice(0, 10),
    ).toBe('2028-01-10');
  });

  it('accepts a Date instance for createdAt, not just an ISO string', () => {
    const result = computeHorizonMaturity(
      new Date('2026-01-10T00:00:00.000Z'),
      6,
      new Date('2026-07-10T00:00:00.000Z'),
    );
    expect(result.status).toBe('IN_WINDOW');
  });

  describe('month-end / leap-day overflow (JS setUTCMonth day-overflow, accepted per D1)', () => {
    it('rolls a month-end anchor into the next month (2026-08-31 + 6m -> 2027-03-03, Feb has no 31st)', () => {
      const rolled = computeHorizonMaturity(
        '2026-08-31',
        6,
        new Date('2027-03-03T00:00:00.000Z'),
      );
      expect(rolled.maturityDate.toISOString().slice(0, 10)).toBe('2027-03-03');
      expect(rolled.status).toBe('IN_WINDOW');

      // Classification stays coherent around the rolled date: the day before is still the future.
      const dayBefore = computeHorizonMaturity(
        '2026-08-31',
        6,
        new Date('2027-03-02T00:00:00.000Z'),
      );
      expect(dayBefore.status).toBe('NOT_YET_REACHED');
    });

    it('rolls a leap-day anchor into March the following (non-leap) year (2028-02-29 + 12m -> 2029-03-01)', () => {
      const atBoundary = computeHorizonMaturity(
        '2028-02-29',
        12,
        new Date('2029-03-15T00:00:00.000Z'),
      );
      expect(atBoundary.maturityDate.toISOString().slice(0, 10)).toBe('2029-03-01');
      // Tolerance boundary (rolled maturity + 14 days) is still IN_WINDOW ...
      expect(atBoundary.status).toBe('IN_WINDOW');

      // ... one day later it is MISSED, same as any non-overflowing anchor.
      const pastBoundary = computeHorizonMaturity(
        '2028-02-29',
        12,
        new Date('2029-03-16T00:00:00.000Z'),
      );
      expect(pastBoundary.status).toBe('MISSED');
    });
  });
});
