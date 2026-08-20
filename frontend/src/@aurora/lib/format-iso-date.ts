import { formatUtcDate } from './format-utc-date';
import { utcDatePrefix } from './utc-date-prefix';
import { utcTimeHhMm } from './utc-time-hhmm';

/** Bare `YYYY-MM-DD`, the shape an Aurora `type: date` scalar arrives in. */
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Shaping options for {@link formatIsoDate}. */
export interface FormatIsoDateOptions {
  /**
   * Append the UTC time as `HH:mm`. Set it for Aurora `type: dateTime` values,
   * whose time carries meaning; leave it off for `type: date`.
   */
  withTime?: boolean;
}

/**
 * Renders an Aurora ISO date scalar for display as `DD-MM-YYYY`, optionally
 * followed by the UTC time as `HH:mm`.
 *
 * Handles both shapes the API emits under the single `GraphQLISODateTime`
 * scalar, which the generated TypeScript flattens to `string`:
 * - `type: date` → bare `YYYY-MM-DD`
 * - `type: dateTime` → full `YYYY-MM-DDTHH:mm:ssZ`
 *
 * **UTC frame.** The whole Aurora date stack is UTC: `au-date-picker` provides
 * `BrnUtcDateAdapter` and persists via `utcDatePrefix()`. This function reads
 * UTC components too, so a value shown in a table matches the same value opened
 * in the form — no off-by-one for users whose offset crosses midnight.
 *
 * An unparseable value is echoed back rather than blanked: a table cell that
 * silently empties hides the problem, one that shows `not-a-date` reports it.
 * A date-only value the calendar rejects counts as unparseable even though
 * `new Date()` accepts it — `new Date('2026-02-30')` rolls over to March 2, and
 * rendering a date the row never held is worse than showing the raw value.
 *
 * **Assumes a UTC-anchored input.** Every shape the API emits is either a bare
 * date or a `Z`-suffixed timestamp, because `GraphQLISODateTime` serialises via
 * `toISOString()`. A zone-LESS datetime (`2026-08-18T14:23:45`) is not part of
 * that contract; ECMA-262 parses it as local wall-clock time, so feeding one in
 * can shift the rendered day by the machine offset.
 *
 * @param iso The ISO scalar, or `null` / `undefined` / `''` when absent.
 * @param options See {@link FormatIsoDateOptions}.
 * @returns The formatted value, or `''` when the input is absent.
 *
 * @example
 * formatIsoDate('2026-08-18');                              // → '18-08-2026'
 * formatIsoDate('2026-08-18T14:23:45Z', { withTime: true }); // → '18-08-2026 14:23'
 */
export function formatIsoDate(
  iso: string | null | undefined,
  options?: FormatIsoDateOptions,
): string {
  if (!iso) return '';

  const date = new Date(iso);
  if (isNaN(date.getTime())) return iso;

  // Round-trip guard: catches a date `new Date()` silently rolled over.
  if (DATE_ONLY.test(iso) && utcDatePrefix(date) !== iso) return iso;

  const day = formatUtcDate(date);
  return options?.withTime ? `${day} ${utcTimeHhMm(date)}` : day;
}
