import {
  billerAddDaysToDate,
  billerAnniversaryInYear,
  billerCountDaysInclusive,
  billerCountWholeMonths,
  billerFirstDayOfNextMonth,
} from './biller-calendar-arithmetic.function';

/**
 * The calendar arithmetic the calculation rules reason with (design D2, last paragraph). Every row
 * here is also a guard on the seam's "reads no clock" contract: these functions take dates as
 * `YYYY-MM-DD` strings and construct no `Date`, so the process timezone cannot change an answer —
 * the defect `billerDerivePeriodBounds` exists to close.
 */
describe('billerAnniversaryInYear', () => {
  it('keeps the month and the day of the original date', () => {
    expect(billerAnniversaryInYear('2020-01-15', 2026)).toBe('2026-01-15');
    expect(billerAnniversaryInYear('2020-12-31', 2027)).toBe('2027-12-31');
  });

  it('clamps a 29 February delivery to the 28th in a non-leap year (design D6)', () => {
    // Mutation this catches: emitting '2026-02-29', a date that does not exist and that every
    // later comparison would sort wrongly against the real end of February.
    expect(billerAnniversaryInYear('2020-02-29', 2026)).toBe('2026-02-28');
  });

  it('keeps 29 February in a leap year', () => {
    expect(billerAnniversaryInYear('2020-02-29', 2024)).toBe('2024-02-29');
    expect(billerAnniversaryInYear('2020-02-29', 2000)).toBe('2000-02-29');
    // 1900 is divisible by 4 and by 100 but not by 400 — not a leap year.
    expect(billerAnniversaryInYear('2020-02-29', 1900)).toBe('1900-02-28');
  });

  it('rejects a value that is not a calendar date, instead of building a nonsense string', () => {
    expect(() => billerAnniversaryInYear('2020-1-5', 2026)).toThrow(/calendar date/);
    expect(() => billerAnniversaryInYear('', 2026)).toThrow(/calendar date/);
  });
});

describe('billerCountWholeMonths', () => {
  it('counts the whole months elapsed between two dates', () => {
    // The design's worked refund case: a January anniversary and a March deregistration are two
    // whole months apart, which makes March the third CONSUMED month (design D6).
    expect(billerCountWholeMonths('2026-01-01', '2026-03-15')).toBe(2);
    expect(billerCountWholeMonths('2026-01-01', '2026-12-05')).toBe(11);
    expect(billerCountWholeMonths('2026-01-01', '2027-01-01')).toBe(12);
  });

  it('counts zero for a same-month pair and for the same day', () => {
    expect(billerCountWholeMonths('2026-01-10', '2026-01-20')).toBe(0);
    expect(billerCountWholeMonths('2026-01-01', '2026-01-01')).toBe(0);
  });

  it('does not count a month that has not completed, comparing the day of the month', () => {
    // Mutation this catches: a plain month subtraction, which would call 20 January to 10 February
    // one whole month and consume a month the customer has not had.
    expect(billerCountWholeMonths('2026-01-20', '2026-02-10')).toBe(0);
    expect(billerCountWholeMonths('2026-01-20', '2026-02-20')).toBe(1);
  });

  it('crosses a year boundary', () => {
    expect(billerCountWholeMonths('2026-12-15', '2027-01-15')).toBe(1);
    expect(billerCountWholeMonths('2026-12-15', '2027-01-14')).toBe(0);
  });

  it('counts eleven whole months for a leap-day anniversary one day short of a year', () => {
    expect(billerCountWholeMonths('2024-02-29', '2025-02-28')).toBe(11);
    expect(billerCountWholeMonths('2024-02-29', '2025-03-01')).toBe(12);
  });
});

describe('billerCountDaysInclusive', () => {
  it('counts both ends of a closed window', () => {
    expect(billerCountDaysInclusive('2026-01-01', '2026-01-01')).toBe(1);
    expect(billerCountDaysInclusive('2026-12-31', '2027-01-01')).toBe(2);
  });

  it('counts a whole non-leap year as 365 days and a leap year as 366', () => {
    // The `prorationBase: 'DAILY'` divisor: a 366-day annual window divides by 366 (task 3.2).
    expect(billerCountDaysInclusive('2026-01-01', '2026-12-31')).toBe(365);
    expect(billerCountDaysInclusive('2024-01-01', '2024-12-31')).toBe(366);
  });

  it('counts the unconsumed tail of an annual window', () => {
    expect(billerCountDaysInclusive('2026-03-16', '2026-12-31')).toBe(291);
  });

  it('counts zero for an empty window, because a device deregistered on the last day of its year refunds nothing', () => {
    expect(billerCountDaysInclusive('2027-01-01', '2026-12-31')).toBe(0);
  });
});

describe('billerAddDaysToDate', () => {
  it('crosses a month and a year boundary in both directions', () => {
    expect(billerAddDaysToDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(billerAddDaysToDate('2027-01-01', -1)).toBe('2026-12-31');
    expect(billerAddDaysToDate('2026-01-01', 0)).toBe('2026-01-01');
  });

  it('lands on 29 February in a leap year and on the 28th otherwise', () => {
    expect(billerAddDaysToDate('2024-03-01', -1)).toBe('2024-02-29');
    expect(billerAddDaysToDate('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('billerFirstDayOfNextMonth', () => {
  it('opens the refunded window on the first day after the consumed month (design D6)', () => {
    expect(billerFirstDayOfNextMonth('2026-03-15')).toBe('2026-04-01');
    expect(billerFirstDayOfNextMonth('2026-03-01')).toBe('2026-04-01');
  });

  it('crosses a year boundary', () => {
    expect(billerFirstDayOfNextMonth('2026-12-05')).toBe('2027-01-01');
  });
});
