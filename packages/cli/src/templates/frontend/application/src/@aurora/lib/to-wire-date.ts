/**
 * Normalises any date value the server serves to the canonical wire shape of an
 * Aurora `type: dateTime`: a UTC ISO timestamp (`YYYY-MM-DDTHH:mm:ss.sssZ`).
 *
 * **Why this exists.** `GraphQLISODateTime` has no `@Scalar()` implementation
 * in this backend, so graphql-js serialises it with `identityFunc` and the
 * Postgres driver's raw text reaches the browser unchanged — a `dateTime`
 * column reads back as `2026-08-30 22:00:00+00` (a space instead of `T`, `+00`
 * instead of `Z`), not the UTC ISO shape the write side demands. This is the
 * seam that reconciles the two.
 *
 * A `type: date` value needs no equivalent: it already arrives as a bare
 * `YYYY-MM-DD`, the exact write-side shape, so there is nothing to normalise —
 * do not restore a wrapper for it "for symmetry".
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
