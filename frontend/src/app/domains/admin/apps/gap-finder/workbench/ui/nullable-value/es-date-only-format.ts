/**
 * TZ-stable `dd/mm` formatting for a date-only (`YYYY-MM-DD`) field — e.g. FX `rateDate`
 * (freshness of the RATE, a calendar day, never a real instant; contrast `ingestedAt`, a true
 * timestamp formatted with `formatEsTimestamp`). Parses the 10-char string directly with a regex
 * instead of round-tripping through `new Date(dateOnly).getDate()`: the latter parses a bare date
 * as UTC midnight, and reading it back with LOCAL getters day-shifts by one in any
 * negative-UTC-offset zone — fabricating a date that was never in the source data (same
 * TZ-stability principle as `decisions.page.ts`'s `String(study.studyDate).slice(0, 10)`).
 */
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})/;

/** Returns `null` (never throws, never fabricates a date) when `dateOnly` is `null` or unparsable. */
export function formatEsDateOnly(dateOnly: string | null): string | null {
  if (dateOnly === null) return null;

  const match = DATE_ONLY_PATTERN.exec(dateOnly);
  if (!match) return null;

  const [, , month, day] = match;
  return `${day}/${month}`;
}
