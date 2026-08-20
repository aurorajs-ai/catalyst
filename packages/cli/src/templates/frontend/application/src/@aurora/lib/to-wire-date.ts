import { utcDatePrefix } from './utc-date-prefix';

/**
 * Reduces any date value the server serves to the canonical wire shape of an
 * Aurora `type: date`: a bare `YYYY-MM-DD`.
 *
 * **Why this exists.** The server applies no timezone and no formatting to a
 * date field, and a `type: date` is stored in a Postgres `timestamptz` column
 * that Drizzle reads back as raw text — so a read yields
 * `2026-08-01 00:00:00+00`. The write side demands `YYYY-MM-DD`. A form that
 * seeds its model straight from the read value therefore fails validation on
 * the next save even for a field the user never touched. Normalising at the
 * seam where server data becomes form state is what keeps the two ends of the
 * contract in agreement.
 *
 * **UTC frame.** The day is taken from UTC components, the same frame
 * `au-date-picker` persists in, so the value shown and the value stored cannot
 * disagree. A row whose timestamptz carries a non-zero offset can therefore
 * land on the neighbouring day — inherent to storing a calendar date as an
 * instant, and the reason a real `DATE` column would be the deeper fix.
 *
 * An unparseable value passes through untouched so the server can reject it
 * with a precise message; nulling it would discard data the row really holds.
 *
 * @param value The value as received from the API.
 * @returns A bare `YYYY-MM-DD`, the original string when unparseable, or `null`.
 *
 * @example
 * toWireDate('2026-08-01 00:00:00+00'); // → '2026-08-01'
 */
export function toWireDate(value: string | null | undefined): string | null {
  if (!value) return null;

  const date = new Date(value);
  if (isNaN(date.getTime())) return value;

  const day = utcDatePrefix(date);
  // A calendar-invalid input (`2026-02-30`, which `new Date` rolls over) must
  // not be silently rewritten into the rolled-over day.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value) && day !== value) return value;

  return day;
}

/**
 * Normalises any date value the server serves to the canonical wire shape of an
 * Aurora `type: dateTime`: a UTC ISO timestamp (`YYYY-MM-DDTHH:mm:ss.sssZ`).
 *
 * Same seam and same reason as {@link toWireDate}: the server hands back the
 * stored value verbatim (`2026-08-01 14:23:45+00`) and expects UTC on the way
 * in, so the form model must hold the canonical shape rather than whatever the
 * read produced.
 *
 * The instant is preserved, never truncated — an offset-bearing value is
 * converted to the same moment expressed in UTC.
 *
 * @param value The value as received from the API.
 * @returns A UTC ISO timestamp, the original string when unparseable, or `null`.
 *
 * @example
 * toWireDateTime('2026-08-01T16:23:45+02:00'); // → '2026-08-01T14:23:45.000Z'
 */
export function toWireDateTime(value: string | null | undefined): string | null {
  if (!value) return null;

  const date = new Date(value);
  if (isNaN(date.getTime())) return value;

  return date.toISOString();
}
