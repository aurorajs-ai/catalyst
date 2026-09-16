/**
 * Prints a stored `YYYY-MM-DD` date (or the date portion of a full ISO datetime) as `dd/mm/aaaa`.
 * Slices the string's own digits rather than routing through `Date`/`Intl` — a `Date`-based
 * conversion reads the zone-less string in whatever zone the process happens to run under, which is
 * exactly the drift this bounded context's own `dateTime` type handler documents and refuses to do
 * (see `packages/core-back`'s `DateTimeTypeHandler`). The document's format is fixed regardless of
 * the caller's or the server's locale (spec: "Amounts, dates and times follow the document's own
 * formats").
 */
export function billerFormatDate(value: string): string {
  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}
