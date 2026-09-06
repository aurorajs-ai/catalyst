/**
 * The calendar arithmetic the calculation rules reason with: the anniversary of a delivery date in
 * a given year, the whole months elapsed between two dates, the days a closed window contains, a
 * day shift, and the first day of the month after a date.
 *
 * **No `Date` object is constructed anywhere in this file**, following
 * `billerDerivePeriodBounds` (design D2, last paragraph). Two reasons, both measured rather than
 * assumed: `new Date(y, m, d)` builds the value in the process timezone before it serialises as
 * UTC, which silently lost the last calendar day of a period in Europe/Madrid; and the calculator
 * seam's contract test asserts it "reads no clock", which `new Date()` without an argument breaks
 * the moment anyone reaches for it. Day counting therefore goes through a days-from-civil
 * conversion that is pure integer arithmetic.
 *
 * The five operations share one file because they share the leap-year rule and the days-in-month
 * table; splitting them one-per-file would copy that table five times, and a second copy of a
 * calendar table is a second place for February to be wrong.
 */

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

interface BillerDateParts {
  year: number;
  month: number;
  day: number;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  return month === 2 && isLeapYear(year) ? 29 : DAYS_IN_MONTH[month - 1];
}

function parseDate(date: string): BillerDateParts {
  const match = CALENDAR_DATE.exec(date);

  if (!match) {
    throw new Error(`'${date}' is not a calendar date in YYYY-MM-DD format.`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new Error(`'${date}' is not a calendar date that exists.`);
  }

  return { year, month, day };
}

function formatDate(parts: BillerDateParts): string {
  const month = String(parts.month).padStart(2, '0');
  const day = String(parts.day).padStart(2, '0');

  return `${parts.year}-${month}-${day}`;
}

/**
 * Days since 1970-01-01, by Howard Hinnant's days-from-civil algorithm — integer arithmetic only,
 * exact for every proleptic Gregorian date, and independent of any timezone.
 */
function toDayNumber(parts: BillerDateParts): number {
  const shiftedYear = parts.month <= 2 ? parts.year - 1 : parts.year;
  const era = Math.floor(shiftedYear / 400);
  const yearOfEra = shiftedYear - era * 400;
  const shiftedMonth = parts.month > 2 ? parts.month - 3 : parts.month + 9;
  const dayOfYear = Math.floor((153 * shiftedMonth + 2) / 5) + parts.day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;

  return era * 146097 + dayOfEra - 719468;
}

/** The inverse of `toDayNumber` — civil-from-days, same algorithm read backwards. */
function fromDayNumber(dayNumber: number): BillerDateParts {
  const shifted = dayNumber + 719468;
  const era = Math.floor(shifted / 146097);
  const dayOfEra = shifted - era * 146097;
  const yearOfEra = Math.floor(
    (dayOfEra - Math.floor(dayOfEra / 1460) + Math.floor(dayOfEra / 36524) - Math.floor(dayOfEra / 146096)) / 365,
  );
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const shiftedMonth = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * shiftedMonth + 2) / 5) + 1;
  const month = shiftedMonth < 10 ? shiftedMonth + 3 : shiftedMonth - 9;
  const shiftedYear = yearOfEra + era * 400;

  return { year: month <= 2 ? shiftedYear + 1 : shiftedYear, month, day };
}

/**
 * The anniversary of `date` in `year` — the same month and day, with 29 February clamped to the
 * 28th in a non-leap year (design D6). This affects the refund only: CN-1's anniversary test
 * compares the MONTH, so a leap day never changes whether an annual fee is due.
 */
export function billerAnniversaryInYear(date: string, year: number): string {
  const parts = parseDate(date);
  const day = Math.min(parts.day, daysInMonth(year, parts.month));

  return formatDate({ year, month: parts.month, day });
}

/**
 * The whole months elapsed from `from` to `to` — the month difference, minus one when the day of
 * the month has not come round yet, so 20 January to 10 February is zero whole months and 20
 * February is one. Design D6 counts the consumed months of an annual window with it.
 */
export function billerCountWholeMonths(from: string, to: string): number {
  const start = parseDate(from);
  const end = parseDate(to);
  const monthDifference = (end.year - start.year) * 12 + (end.month - start.month);

  return end.day >= start.day ? monthDifference : monthDifference - 1;
}

/** The days a closed window `[from, to]` contains, both ends included; zero when it is empty. */
export function billerCountDaysInclusive(from: string, to: string): number {
  const days = toDayNumber(parseDate(to)) - toDayNumber(parseDate(from)) + 1;

  return days > 0 ? days : 0;
}

/** `date` shifted by `days`, which may be negative. */
export function billerAddDaysToDate(date: string, days: number): string {
  return formatDate(fromDayNumber(toDayNumber(parseDate(date)) + days));
}

/** The first day of the month after `date` — where a MONTHLY refunded window opens (design D6). */
export function billerFirstDayOfNextMonth(date: string): string {
  const parts = parseDate(date);
  const rollsOver = parts.month === 12;

  return formatDate({
    year: rollsOver ? parts.year + 1 : parts.year,
    month: rollsOver ? 1 : parts.month + 1,
    day: 1,
  });
}
