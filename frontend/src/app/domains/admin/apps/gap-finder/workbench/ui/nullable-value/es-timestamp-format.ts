/**
 * es-ES short timestamp formatting for the gap-finder workbench: `dd/mm HH:mm` (design.md
 * "Cabecera": SourceBadge's "FMP · 04/07 22:10" is a technical readout, not a sentence). Manual
 * zero-padding rather than `Intl.DateTimeFormat`'s `2-digit` option — the latter is not reliably
 * zero-padded across the ICU data available in every runtime this app tests under. Renders in the
 * viewer's LOCAL time (same as the native `Date` getters), not UTC.
 */
function pad2(value: number): string {
  return value.toString().padStart(2, '0');
}

/** Returns `null` (never throws, never fabricates a date) when `iso` is `null` or unparsable. */
export function formatEsTimestamp(iso: string | null): string | null {
  if (iso === null) return null;

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  return `${day}/${month} ${hours}:${minutes}`;
}
