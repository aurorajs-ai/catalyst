// Matches BOTH shapes this document ever receives: `T` for a hand-built ISO literal, and a plain
// space for what Postgres actually returns — every `timestamp(mode:'string', withTimezone:true)`
// column (e.g. `biller_transit.occurred_at`) round-trips as `YYYY-MM-DD HH:mm:ss+00`, never as ISO
// with a `T`, because drizzle installs a noop parser for that mode and neither `DateTypeHandler` nor
// `DateTimeTypeHandler` defines `format()`.
const TIME_PATTERN = /[ T](\d{2}):(\d{2}):(\d{2})/;

/**
 * Prints the hours, minutes and seconds of a stored datetime verbatim — no `Date` object, no
 * timezone conversion. The document prints the instant's own recorded clock reading, not a
 * reprojection into any viewer's zone.
 */
export function billerFormatTime(value: string): string {
  const match = TIME_PATTERN.exec(value);
  if (!match) {
    throw new Error(
      `billerFormatTime: '${value}' is not a datetime with a time component (expected 'YYYY-MM-DD HH:mm:ss' or 'YYYY-MM-DDTHH:mm:ss')`,
    );
  }
  const [, hours, minutes, seconds] = match;
  return `${hours}:${minutes}:${seconds}`;
}
