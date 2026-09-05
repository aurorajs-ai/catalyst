import { billerDerivePeriodBounds } from './biller-derive-period-bounds.function';

describe('billerDerivePeriodBounds()', () => {
  it('derives the calendar bounds of a 31-day month', () => {
    // Mutation this catches: any bound off by one day would land on the 30th or the 1st of the
    // following month instead of the true last day.
    expect(billerDerivePeriodBounds('202607')).toEqual({
      periodStart: '2026-07-01',
      periodEnd: '2026-07-31',
      periodStartInstant: '2026-07-01T00:00:00.000Z',
      periodEndInstant: '2026-07-31T23:59:59.999Z',
    });
  });

  it('derives the calendar bounds of a 30-day month', () => {
    expect(billerDerivePeriodBounds('202606')).toMatchObject({
      periodStart: '2026-06-01',
      periodEnd: '2026-06-30',
    });
  });

  it('derives February of a leap year as 29 days', () => {
    expect(billerDerivePeriodBounds('202402')).toMatchObject({
      periodEnd: '2024-02-29',
    });
  });

  it('derives February of a non-leap year as 28 days', () => {
    expect(billerDerivePeriodBounds('202302')).toMatchObject({
      periodEnd: '2023-02-28',
    });
  });

  it('is timezone-independent — the result does not depend on the process TZ', () => {
    // Mutation this catches: computing periodEnd via `new Date(year, month, 0)` (local time) and
    // serialising with `.toISOString()` — under a positive-offset TZ that construction loses the
    // last calendar day (e.g. '202607' would come back as '2026-07-30'). This test pins TZ to a
    // positive offset (Europe/Madrid, this project's own environment) so the OLD implementation
    // would fail here for the right reason: a pure string/date-table computation never consults
    // the process TZ at all.
    const originalTz = process.env.TZ;
    process.env.TZ = 'Europe/Madrid';

    try {
      expect(billerDerivePeriodBounds('202607')).toEqual({
        periodStart: '2026-07-01',
        periodEnd: '2026-07-31',
        periodStartInstant: '2026-07-01T00:00:00.000Z',
        periodEndInstant: '2026-07-31T23:59:59.999Z',
      });
    } finally {
      process.env.TZ = originalTz;
    }
  });
});
