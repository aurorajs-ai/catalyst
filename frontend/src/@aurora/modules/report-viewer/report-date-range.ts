/**
 * Converts a picked `dateRange` filter (two `YYYY-MM-DD` day strings, as an
 * `<input type="date">` emits) into instants in the USER'S OWN timezone
 * (design D4): `from` is the local start of the picked "from" day, `to` is
 * the local start of the day AFTER the picked "to" day — so the backend's
 * `within` operator (`start >= from AND end < to`) is a true half-open
 * containment over the whole "to" day.
 *
 * Returns `null` when either day is empty — the filter form's contract is
 * "an incomplete date range emits no filter" (spec: report-viewer.md), so the
 * caller can `if (result) { ... }` instead of re-checking emptiness itself.
 *
 * Pure function, no Angular imports — unit-testable without the JIT compiler.
 * `new Date(year, monthIndex, day)` rolls over month/year boundaries
 * correctly (e.g. day 31 of a 30-day month lands on day 1 of the next month).
 */
export function reportDateRange(
  fromDay: string,
  toDay: string,
): { from: string; to: string } | null {
  if (!fromDay || !toDay) {
    return null;
  }

  const [fromYear, fromMonth, fromDate] = parseDay(fromDay);
  const [toYear, toMonth, toDate] = parseDay(toDay);

  const from = new Date(fromYear, fromMonth - 1, fromDate).toISOString();
  const to = new Date(toYear, toMonth - 1, toDate + 1).toISOString();

  return { from, to };
}

function parseDay(day: string): [number, number, number] {
  const [year, month, date] = day.split('-').map(Number);
  return [year, month, date];
}
