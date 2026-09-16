// Matches the date portion regardless of what follows it: nothing (a bare date), a space (what
// Postgres returns for a `timestamp(mode:'string', withTimezone:true)` column), or `T` (a hand-built
// ISO literal). See `biller-format-time.function.ts` for why both separators are real.
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:[ T]|$)/;

/**
 * Prints a stored date as `dd/mm/aaaa`. Slices the string's own digits rather than routing through
 * `Date`/`Intl` — a `Date`-based conversion reads the zone-less string in whatever zone the process
 * happens to run under, which is exactly the drift this bounded context's own `dateTime` type
 * handler documents and refuses to do (see `packages/core-back`'s `DateTimeTypeHandler`). The
 * document's format is fixed regardless of the caller's or the server's locale (spec: "Amounts,
 * dates and times follow the document's own formats").
 */
export function billerFormatDate(value: string): string {
  const match = DATE_PATTERN.exec(value);
  if (!match) {
    throw new Error(`billerFormatDate: '${value}' does not start with a 'YYYY-MM-DD' date`);
  }
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}
