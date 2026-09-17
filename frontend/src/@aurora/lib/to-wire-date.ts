/**
 * Converts the text the API returns for an Aurora `type: dateTime` into a UTC
 * ISO timestamp (`YYYY-MM-DDTHH:mm:ss.sssZ`) for the form model, preserving the
 * instant rather than truncating it. `GraphQLISODateTime` is declared in the SDL
 * with no `@Scalar()` implementation, so graphql-js serialises it with
 * `identityFunc` and the Postgres driver's raw text reaches the browser
 * unchanged: `2026-08-30 22:00:00+00`.
 *
 * A `type: date` value arrives as a bare `YYYY-MM-DD` and needs no equivalent —
 * do not restore a wrapper for it "for symmetry".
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
