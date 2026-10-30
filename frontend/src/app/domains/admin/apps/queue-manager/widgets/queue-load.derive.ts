/** Display formatting only: the load arithmetic lives in the backend. */

export const NO_VALUE_TEXT = '—';

const MS_PER_SECOND = 1_000;
const SECONDS_PER_HOUR = 3_600;
const SECONDS_PER_MINUTE = 60;

/** Ratio to percentage with one decimal, so 69.6 % is never shown as 70 % next to "Holgada". */
export function toPercent(ratio: number): number {
  return Math.round(ratio * 1000) / 10;
}

export function formatPercent(ratio: number | null): string {
  return ratio === null ? NO_VALUE_TEXT : `${toPercent(ratio)}%`;
}

export function formatTimeToDrain(timeToDrainMs: number | null): string {
  if (timeToDrainMs === null) {
    return NO_VALUE_TEXT;
  }
  const totalSeconds = Math.round(timeToDrainMs / MS_PER_SECOND);
  if (totalSeconds < SECONDS_PER_HOUR) {
    return `${totalSeconds} s`;
  }
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR);
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  return `${hours} h ${minutes} min`;
}
