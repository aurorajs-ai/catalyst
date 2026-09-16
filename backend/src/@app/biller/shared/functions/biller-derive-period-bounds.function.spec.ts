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

  it('refuses a period that is not AAAAMM, instead of returning a malformed bound', () => {
    // Mutation this catches: indexing the month table without validating. 'abc' makes the index
    // NaN and month 13 makes it 12, both of which read back `undefined` — the bound then reads
    // '2026-13-undefined' and reaches Postgres as a window nothing can match. The field schema
    // types `period` as char(6) with no digit or month-range rule, and the launch handler does not
    // check the format, so a malformed value genuinely reaches here.
    expect(() => billerDerivePeriodBounds('abc')).toThrow(/not a period in AAAAMM format/);
    expect(() => billerDerivePeriodBounds('202613')).toThrow(/not a period in AAAAMM format/);
    expect(() => billerDerivePeriodBounds('202600')).toThrow(/not a period in AAAAMM format/);
    expect(() => billerDerivePeriodBounds('2026-7')).toThrow(/not a period in AAAAMM format/);
  });

  it('reads the last calendar day under the positive offset the suite runs in', () => {
    // Mutation this catches: computing periodEnd via `new Date(year, month, 0)` (local time) and
    // serialising with `.toISOString()`, which loses the last calendar day under any positive
    // offset — '202607' would come back as '2026-07-30'.
    //
    // The offset comes from `test/jest-global-setup.ts`, which pins TZ before the runtime starts.
    // It CANNOT be pinned here: jest's node environment hands each test a detached copy of
    // `process.env`, so an assignment inside a test never reaches V8's date cache. An earlier
    // version of this test did exactly that and was therefore inert — the defect above passed it
    // under `TZ=UTC`, where a local date and its UTC serialisation happen to agree.
    expect(process.env.TZ).toBe('Europe/Madrid');
    expect(new Date(2026, 6, 1).getTimezoneOffset()).toBeLessThan(0);

    expect(billerDerivePeriodBounds('202607')).toEqual({
      periodStart: '2026-07-01',
      periodEnd: '2026-07-31',
      periodStartInstant: '2026-07-01T00:00:00.000Z',
      periodEndInstant: '2026-07-31T23:59:59.999Z',
    });
  });
});
