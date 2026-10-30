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

/** The per-queue list shows this many rows; the rest is reached by scrolling inside it. */
const QUEUE_LIST_VISIBLE_ROWS = 3;

export const QUEUE_LIST_ROW_HEIGHT_PX = 28;
export const QUEUE_LIST_VISIBLE_HEIGHT_PX = QUEUE_LIST_VISIBLE_ROWS * QUEUE_LIST_ROW_HEIGHT_PX;

/** Bars never get compressed to fit: the chart grows with the queue count, the wrapper scrolls. */
export function queueListHeightPx(queueCount: number): number {
  return queueCount * QUEUE_LIST_ROW_HEIGHT_PX;
}
