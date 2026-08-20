/**
 * Extracts the UTC wall-clock time (`HH:mm`) from a `Date`.
 *
 * Companion to `utcDatePrefix()`: both read UTC getters so a value rendered by
 * one cannot disagree with a value rendered by the other. Local getters would
 * shift the time by the machine's offset, and — worse — could shift the day too,
 * making the time disagree with the date shown beside it.
 *
 * Minutes are the finest unit on purpose: seconds add noise to a table column
 * without adding information a reader acts on.
 *
 * @param date A `Date` whose UTC components represent the intended instant.
 * @returns The time formatted as `HH:mm`.
 *
 * @example
 * utcTimeHhMm(new Date(Date.UTC(2026, 7, 18, 4, 5))); // → '04:05'
 */
export function utcTimeHhMm(date: Date): string {
  const hours = String(date.getUTCHours()).padStart(2, '0');
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}
